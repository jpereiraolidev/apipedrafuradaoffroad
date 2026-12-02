// server.js
import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import morgan from "morgan"; // <--- ADICIONADO

import routes from "./src/routes.js";
import { tratarErros, verificarAssinaturaGateway } from "./src/middlewares.js";
import { verificarConexao } from "./src/prisma.js";
import { reservaCtrl } from "./src/controllers.js";

const app = express();

// ── LOGS DE REQUISIÇÃO ───────────────────────────────────────
// Em desenvolvimento: colorido e detalhado
// Em produção: formato 'combined' (ideal para Vercel)
app.use(
  morgan(process.env.NODE_ENV === "production" ? "combined" : "dev")
);

// ── Segurança básica ─────────────────────────────────────────
app.disable("x-powered-by");
app.use(helmet());

// ── CORS ─────────────────────────────────────────────────────
const origensPermitidas = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (origensPermitidas.includes(origin)) return cb(null, true);
      return cb(new Error("Origem não permitida pelo CORS"));
    },
    credentials: false,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "x-signature"],
  })
);

// ── Webhook ANTES do express.json() ──────────────────────────
app.post(
  "/api/reservas/pagamento/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
  verificarAssinaturaGateway,
  reservaCtrl.webhookPagamento
);

// ── Body parser global ───────────────────────────────────────
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false }));

// ── Rate limit global ────────────────────────────────────────
app.use(
  "/api",
  rateLimit({
    windowMs: 60_000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.use(
  "/api/auth/login",
  rateLimit({ windowMs: 60_000, max: 5, standardHeaders: true, legacyHeaders: false })
);

// ── Healthcheck ──────────────────────────────────────────────
app.get("/healthz", async (_req, res) => {
  try {
    await verificarConexao();
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error("❌ Falha no healthcheck do banco:", err.message);
    res.status(503).json({ ok: false });
  }
});

// ── Rotas da API ─────────────────────────────────────────────
app.use("/api", routes);

// ── 404 ──────────────────────────────────────────────────────
app.use((req, res) => {
  console.warn(`⚠️  Rota não encontrada: [${req.method}] ${req.originalUrl}`);
  res.status(404).json({ erro: "Rota não encontrada" });
});

// ── Tratamento de erros ──────────────────────────────────────
app.use(tratarErros);

export default app;

// ── Execução local ───────────────────────────────────────────
if (process.env.NODE_ENV !== "production" && process.argv[1]?.endsWith("server.js")) {
  const PORT = process.env.PORT ?? 3000;

  app.listen(PORT, async () => {
    console.log("──────────────────────────────────────────────");
    console.log(`🚀 API Pedra Furada Off Road rodando`);
    console.log(`🌐 URL: http://localhost:${PORT}`);
    console.log(`🩺 Health: http://localhost:${PORT}/healthz`);
    console.log(`🔧 Ambiente: ${process.env.NODE_ENV ?? "development"}`);
    
    // Testa a conexão com o banco de dados no boot
    try {
      await verificarConexao();
      console.log("🗄️  Banco de dados: conectado ✅");
    } catch (err) {
      console.error("🗄️  Banco de dados: FALHOU ❌");
      console.error(err.message);
    }
    console.log("──────────────────────────────────────────────");
  });
}