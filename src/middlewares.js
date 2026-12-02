// src/middlewares.js
// Middlewares de autenticação, autorização, validação e tratamento de erros.
// Nenhuma regra de negócio aqui — apenas guardas de acesso.

import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { prisma } from "./prisma.js";

// ────────────────────────────────────────────────────────────
// Utilitários internos
// ────────────────────────────────────────────────────────────

export class AppError extends Error {
  constructor(message, statusCode = 500, detalhes = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    if (detalhes) this.detalhes = detalhes;
  }
}

// Express 4 não captura rejeições de handlers async. Este wrapper
// garante que `next(err)` seja chamado. No Express 5 isso é nativo,
// mas manter o wrapper não atrapalha e preserva compatibilidade.
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

// ────────────────────────────────────────────────────────────
// Camada 1 — Autenticação
// ────────────────────────────────────────────────────────────

export function autenticarJWT(req, _res, next) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return next(new AppError("Token ausente", 401));
  }

  const token = header.slice(7);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    // Contrato de req.usuario usado por todo o resto da app.
    req.usuario = {
      id: payload.sub,
      perfil: payload.perfil,
      guiaId: payload.guiaId ?? null,
    };

    return next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(new AppError("Token expirado", 401));
    }
    return next(new AppError("Token inválido", 401));
  }
}

// ────────────────────────────────────────────────────────────
// Camada 2 — Autorização por perfil
// ────────────────────────────────────────────────────────────

export function autorizar(...perfis) {
  return (req, _res, next) => {
    if (!req.usuario) {
      return next(new AppError("Não autenticado", 401));
    }
    if (!perfis.includes(req.usuario.perfil)) {
      return next(new AppError("Acesso negado", 403));
    }
    return next();
  };
}

// ────────────────────────────────────────────────────────────
// Camada 2b — Autorização por dono do recurso (guia)
// ────────────────────────────────────────────────────────────

// Verifica que o guia autenticado está designado à saída em questão.
// Admin passa direto. Origem define de onde ler o saidaId:
//   "params" → req.params.saidaId  (ou req.params.id na rota /saidas/:id)
//   "body"   → req.body.saidaId
// Uso: pertenceASaida("params"), pertenceASaida("body", "saidaId")
export function pertenceASaida(origem = "params", campo = undefined) {
  return asyncHandler(async (req, _res, next) => {
    if (req.usuario.perfil === "ADMIN") return next();

    const chave = campo ?? (origem === "params" ? "id" : "saidaId");
    const saidaId = req[origem]?.[chave] ?? req.params.saidaId ?? req.params.id;

    if (!saidaId) {
      throw new AppError("saidaId não informado", 400);
    }

    const saida = await prisma.saidaOperacional.findUnique({
      where: { id: saidaId },
      select: { guiaId: true },
    });

    if (!saida) throw new AppError("Saída não encontrada", 404);

    if (saida.guiaId !== req.usuario.guiaId) {
      throw new AppError("Guia não designado para esta saída", 403);
    }

    return next();
  });
}

// ────────────────────────────────────────────────────────────
// Camada 3 — Validação de entrada (Zod)
// ────────────────────────────────────────────────────────────

// Valida { body, params, query } contra um schema Zod e injeta
// o resultado normalizado em req.dados (NÃO sobrescreve req.body
// para evitar que controllers acessem dados não validados).
export function validar(schema) {
  return (req, _res, next) => {
    const entrada = {
      body: req.body,
      params: req.params,
      query: req.query,
    };

    const result = schema.safeParse(entrada);

    if (!result.success) {
      return next(
        new AppError("Dados inválidos", 422, result.error.flatten())
      );
    }

    req.dados = result.data;
    return next();
  };
}

// ────────────────────────────────────────────────────────────
// Verificação de assinatura do gateway de pagamento
// ────────────────────────────────────────────────────────────

// HMAC-SHA256 do corpo bruto contra o header x-signature.
// IMPORTANTE: requer que req.body seja Buffer (raw), não objeto JSON.
// No server.js, monte a rota do webhook ANTES do express.json() global,
// ou use express.raw({ type: "application/json" }) nessa rota específica.
export function verificarAssinaturaGateway(req, _res, next) {
  const assinaturaRecebida = req.headers["x-signature"];
  const segredo = process.env.GATEWAY_WEBHOOK_SECRET;

  if (!segredo) {
    return next(new AppError("Webhook secret não configurado", 500));
  }

  if (!assinaturaRecebida) {
    return next(new AppError("Assinatura ausente", 401));
  }

  if (!Buffer.isBuffer(req.body)) {
    // Sinaliza erro de configuração, não do cliente.
    return next(
      new AppError(
        "Corpo do webhook deve ser raw (express.raw) para validar assinatura",
        500
      )
    );
  }

  const esperada = crypto
    .createHmac("sha256", segredo)
    .update(req.body)
    .digest("hex");

  const a = Buffer.from(esperada, "utf8");
  const b = Buffer.from(String(assinaturaRecebida), "utf8");

  const valida =
    a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!valida) {
    return next(new AppError("Assinatura inválida", 401));
  }

  // Parseia o JSON já validado e disponibiliza para o controller.
  try {
    req.webhookPayload = JSON.parse(req.body.toString("utf8"));
  } catch {
    return next(new AppError("Payload JSON inválido", 400));
  }

  return next();
}

// ────────────────────────────────────────────────────────────
// Tratamento centralizado de erros (último middleware)
// ────────────────────────────────────────────────────────────

export function tratarErros(err, req, res, _next) {
  const status = err.statusCode ?? 500;
  const isDev = process.env.NODE_ENV !== "production";

  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  // Erros conhecidos do Prisma viram respostas úteis sem vazar SQL.
  if (err.code === "P2025") {
    return res.status(404).json({ erro: "Recurso não encontrado" });
  }
  if (err.code === "P2002") {
    return res.status(409).json({ erro: "Registro duplicado" });
  }
  if (err.code === "P2003") {
    return res
      .status(409)
      .json({ erro: "Recurso referenciado por outro registro" });
  }

  return res.status(status).json({
    erro: status >= 500 && !isDev ? "Erro interno" : err.message,
    ...(err.detalhes && { detalhes: err.detalhes }),
    ...(isDev && status >= 500 && { stack: err.stack }),
  });
}

// ────────────────────────────────────────────────────────────
// Export default agrupado (conveniência)
// ────────────────────────────────────────────────────────────

export default {
  autenticarJWT,
  autorizar,
  pertenceASaida,
  validar,
  verificarAssinaturaGateway,
  tratarErros,
  AppError,
};