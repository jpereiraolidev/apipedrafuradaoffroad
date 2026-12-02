// src/prisma.js
// Instância única (singleton) do PrismaClient para toda a aplicação.
// Nenhuma regra de negócio aqui — apenas ciclo de vida e configuração.

import { PrismaClient } from "@prisma/client";

const isDev  = process.env.NODE_ENV !== "production";
const isTest = process.env.NODE_ENV === "test";

// ── Configuração de logs ─────────────────────────────────────
// Em dev: warn + error (evita poluir o terminal com cada query).
// Em prod: só error. Em test: silencioso.
const logConfig = isTest
  ? []
  : isDev
    ? ["warn", "error"]
    : ["error"];

// ── Singleton ────────────────────────────────────────────────
// Em desenvolvimento, o nodemon recarrega o processo a cada save.
// Sem o cache global, cada reload abriria um novo pool de conexões
// e o Postgres estouraria o limite de conexões em poucos minutos.
const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__prisma__ ??
  new PrismaClient({
    log: logConfig,
    errorFormat: isDev ? "pretty" : "minimal",
  });

if (!isTest) {
  globalForPrisma.__prisma__ = prisma;
}

// ── Helpers de transação ─────────────────────────────────────
// Wrapper fino sobre $transaction só para padronizar o timeout
// e o nível de isolamento em operações críticas (reservas).
// Uso: await withSerializableTx(tx => tx.reserva.create(...))
export function withSerializableTx(fn, { timeout = 10_000 } = {}) {
  return prisma.$transaction(fn, {
    isolationLevel: "Serializable",
    timeout,
  });
}

// ── Healthcheck ──────────────────────────────────────────────
// Chamado por /healthz no server.js. Não use dentro de rotas
// de negócio — é só para o orquestrador saber se o banco responde.
export async function verificarConexao() {
  await prisma.$queryRaw`SELECT 1`;
  return true;
}

// ── Shutdown gracioso ────────────────────────────────────────
// Fecha o pool quando o processo recebe SIGTERM/SIGINT.
// Sem isso, o Postgres fica com conexões órfãs até o timeout.
let encerrando = false;

export async function encerrarPrisma() {
  if (encerrando) return;
  encerrando = true;
  await prisma.$disconnect();
}

if (!isTest) {
  for (const sinal of ["SIGINT", "SIGTERM"]) {
    process.on(sinal, async () => {
      await encerrarPrisma();
      process.exit(0);
    });
  }
}

// ── Export default para conveniência ─────────────────────────
// Permite tanto `import { prisma } from "./prisma.js"` quanto
// `import prisma from "./prisma.js"`. Os controllers usam o nomeado.
export default prisma;