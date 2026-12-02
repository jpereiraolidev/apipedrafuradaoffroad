// src/auth.js
// Serviço de autenticação: hash de senha, emissão/rotação/revogação de tokens.
// Nenhum middleware aqui — quem *verifica* access token é middlewares.js.

import argon2 from "argon2";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { prisma } from "./prisma.js";
import { AppError } from "./middlewares.js";

// ────────────────────────────────────────────────────────────
// Configuração
// ────────────────────────────────────────────────────────────

const ACCESS_TTL   = "15m";
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias

// Parâmetros OWASP 2024 para Argon2id.
const ARGON_OPTS = {
  type: argon2.argon2id,
  memoryCost: 19456, // 19 MiB
  timeCost: 2,
  parallelism: 1,
};

function segredoJWT() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw new AppError("JWT_SECRET ausente ou muito curto", 500);
  }
  return s;
}

// ────────────────────────────────────────────────────────────
// Senhas
// ────────────────────────────────────────────────────────────

export async function hashSenha(senha) {
  if (typeof senha !== "string" || senha.length < 8) {
    throw new AppError("Senha deve ter ao menos 8 caracteres", 422);
  }
  return argon2.hash(senha, ARGON_OPTS);
}

export async function verificarSenha(senha, hash) {
  try {
    return await argon2.verify(hash, senha);
  } catch {
    // Hash corrompido ou formato desconhecido: trata como falha.
    return false;
  }
}

// ────────────────────────────────────────────────────────────
// Access token (JWT curto)
// ────────────────────────────────────────────────────────────

export function gerarAccessToken(usuario) {
  return jwt.sign(
    {
      sub: usuario.id,
      perfil: usuario.perfil,
      guiaId: usuario.guiaId ?? null,
    },
    segredoJWT(),
    { algorithm: "HS256", expiresIn: ACCESS_TTL }
  );
}

// ────────────────────────────────────────────────────────────
// Refresh token (opaco, com hash no banco)
// ────────────────────────────────────────────────────────────

// SHA-256 basta para hash de refresh: o token já tem 256 bits de
// entropia (crypto.randomBytes(32)). Argon2 aqui só encareceria
// sem ganho real — não é um segredo de baixa entropia.
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function gerarRefreshToken(usuarioId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiraEm = new Date(Date.now() + REFRESH_TTL_MS);

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(token),
      usuarioId,
      expiraEm,
    },
  });

  return { token, expiraEm };
}

// ────────────────────────────────────────────────────────────
// Rotação de refresh token
// ────────────────────────────────────────────────────────────

// Consome um refresh token e emite um novo par (access + refresh).
// Detecção de roubo: se o token recebido já estiver revogado, isso
// indica reuso — revogamos TODA a família do usuário e falhamos.
export async function rotacionarRefreshToken(tokenRecebido) {
  if (!tokenRecebido || typeof tokenRecebido !== "string") {
    throw new AppError("Refresh token ausente", 401);
  }

  const tokenHash = hashToken(tokenRecebido);

  const registro = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { usuario: true },
  });

  if (!registro) {
    throw new AppError("Refresh token inválido", 401);
  }

  // Reuso de token já rotacionado/revogado → possível roubo.
  if (registro.revogado) {
    await prisma.refreshToken.updateMany({
      where: { usuarioId: registro.usuarioId, revogado: false },
      data: { revogado: true },
    });
    throw new AppError("Refresh token revogado", 401);
  }

  if (registro.expiraEm.getTime() < Date.now()) {
    throw new AppError("Refresh token expirado", 401);
  }

  if (!registro.usuario.ativo) {
    throw new AppError("Usuário inativo", 403);
  }

  // Revoga o atual e emite um novo na mesma transação.
  return prisma.$transaction(async (tx) => {
    await tx.refreshToken.update({
      where: { id: registro.id },
      data: { revogado: true },
    });

    const novoToken = crypto.randomBytes(32).toString("base64url");
    const expiraEm = new Date(Date.now() + REFRESH_TTL_MS);

    await tx.refreshToken.create({
      data: {
        tokenHash: hashToken(novoToken),
        usuarioId: registro.usuarioId,
        expiraEm,
      },
    });

    const accessToken = gerarAccessToken(registro.usuario);

    return { accessToken, refreshToken: novoToken, expiraEm };
  });
}

// ────────────────────────────────────────────────────────────
// Revogação
// ────────────────────────────────────────────────────────────

export async function revogarRefreshToken(tokenRecebido) {
  if (!tokenRecebido) return;
  const tokenHash = hashToken(tokenRecebido);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revogado: false },
    data: { revogado: true },
  });
}

export async function revogarTodosDoUsuario(usuarioId) {
  await prisma.refreshToken.updateMany({
    where: { usuarioId, revogado: false },
    data: { revogado: true },
  });
}

// ────────────────────────────────────────────────────────────
// Login e alteração de senha
// ────────────────────────────────────────────────────────────

// Erros sempre genéricos: não revelar se o email existe nem se a
// senha está errada. Isso é parte do contrato de segurança.
export async function autenticarCredenciais(email, senha) {
  if (!email || !senha) {
    throw new AppError("Credenciais inválidas", 401);
  }

  const usuario = await prisma.usuario.findUnique({ where: { email } });

  // Verifica o hash mesmo quando o usuário não existe, para não vazar
  // a existência do email pelo tempo de resposta.
  const hashFake =
    "$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHQ$ZmFrZWhhc2hmYWtl";
  const valido = usuario
    ? await verificarSenha(senha, usuario.senhaHash)
    : await verificarSenha(senha, hashFake);

  if (!usuario || !valido) {
    throw new AppError("Credenciais inválidas", 401);
  }

  if (!usuario.ativo) {
    throw new AppError("Conta desativada", 403);
  }

  return usuario;
}

// Troca de senha autenticada. Revoga todos os refresh tokens ao final.
export async function alterarSenha(usuarioId, senhaAtual, novaSenha) {
  const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
  if (!usuario) throw new AppError("Usuário não encontrado", 404);

  const ok = await verificarSenha(senhaAtual, usuario.senhaHash);
  if (!ok) throw new AppError("Senha atual incorreta", 401);

  if (senhaAtual === novaSenha) {
    throw new AppError("Nova senha deve ser diferente da atual", 422);
  }

  const senhaHash = await hashSenha(novaSenha);

  await prisma.$transaction([
    prisma.usuario.update({
      where: { id: usuarioId },
      data: { senhaHash },
    }),
    prisma.refreshToken.updateMany({
      where: { usuarioId, revogado: false },
      data: { revogado: true },
    }),
  ]);
}

// ────────────────────────────────────────────────────────────
// Export default agrupado (conveniência)
// ────────────────────────────────────────────────────────────

export default {
  hashSenha,
  verificarSenha,
  gerarAccessToken,
  gerarRefreshToken,
  rotacionarRefreshToken,
  revogarRefreshToken,
  revogarTodosDoUsuario,
  autenticarCredenciais,
  alterarSenha,
};