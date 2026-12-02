// src/routes.js
// Rotas consolidadas da API — Pedra Furada Off Road
// Prefixo global: /api (aplicado no server.js)

import { Router } from "express";

// ── Middlewares ──────────────────────────────────────────────
import { autenticarJWT, autorizar, validar, pertenceASaida } from "./middlewares.js";

// ── Controllers (Arquivo Único) ──────────────────────────────
import { 
  authCtrl, destinoCtrl, pacoteCtrl, parceiroCtrl, 
  turistaCtrl, reservaCtrl, saidaCtrl, guiaCtrl, 
  veiculoCtrl, checkinCtrl, financeiroCtrl, dashboardCtrl 
} from "./controllers.js";

// ── Schemas (Zod) ────────────────────────────────────────────
import * as S from "./schemas/index.js";

const router = Router();

// ════════════════════════════════════════════════════════════
// AUTH — /api/auth
// ════════════════════════════════════════════════════════════
router.post("/auth/login",          validar(S.loginSchema),         authCtrl.login);
router.post("/auth/refresh",        validar(S.refreshSchema),       authCtrl.refresh);
router.post("/auth/logout",         autenticarJWT,                  authCtrl.logout);
router.get ("/auth/me",             autenticarJWT,                  authCtrl.me);
router.patch("/auth/alterar-senha", autenticarJWT, validar(S.alterarSenhaSchema), authCtrl.alterarSenha);

// ════════════════════════════════════════════════════════════
// DESTINOS — /api/destinos
// ════════════════════════════════════════════════════════════
router.get   ("/destinos",      destinoCtrl.listar);
router.get   ("/destinos/:id",  destinoCtrl.buscarPorId);
router.post  ("/destinos",      autenticarJWT, autorizar("ADMIN"), validar(S.destinoSchema), destinoCtrl.criar);
router.put   ("/destinos/:id",  autenticarJWT, autorizar("ADMIN"), validar(S.destinoSchema), destinoCtrl.atualizar);
router.delete("/destinos/:id",  autenticarJWT, autorizar("ADMIN"), destinoCtrl.remover);

// ════════════════════════════════════════════════════════════
// PACOTES — /api/pacotes
// ════════════════════════════════════════════════════════════
router.get   ("/pacotes",              pacoteCtrl.listar);
router.get   ("/pacotes/:id",          pacoteCtrl.buscarPorId);
router.post  ("/pacotes",              autenticarJWT, autorizar("ADMIN"), validar(S.pacoteSchema), pacoteCtrl.criar);
router.put   ("/pacotes/:id",          autenticarJWT, autorizar("ADMIN"), validar(S.pacoteSchema), pacoteCtrl.atualizar);
router.delete("/pacotes/:id",          autenticarJWT, autorizar("ADMIN"), pacoteCtrl.remover);
router.put   ("/pacotes/:id/destinos", autenticarJWT, autorizar("ADMIN"), validar(S.pacoteDestinosSchema), pacoteCtrl.associarDestinos);
router.patch ("/pacotes/:id/publicar", autenticarJWT, autorizar("ADMIN"), pacoteCtrl.publicar);

// ════════════════════════════════════════════════════════════
// PARCEIROS — /api/parceiros
// ════════════════════════════════════════════════════════════
router.get   ("/parceiros",              parceiroCtrl.listar);
router.get   ("/parceiros/:slug",        parceiroCtrl.buscarPorSlug);
router.post  ("/parceiros",              autenticarJWT, autorizar("ADMIN"), validar(S.parceiroSchema), parceiroCtrl.criar);
router.put   ("/parceiros/:id",          autenticarJWT, autorizar("ADMIN"), validar(S.parceiroSchema), parceiroCtrl.atualizar);
router.delete("/parceiros/:id",          autenticarJWT, autorizar("ADMIN"), parceiroCtrl.remover);
router.patch ("/parceiros/:id/status",   autenticarJWT, autorizar("ADMIN"), parceiroCtrl.alterarStatus);
router.patch ("/parceiros/:id/destaque", autenticarJWT, autorizar("ADMIN"), parceiroCtrl.alterarDestaque);
router.patch ("/parceiros/:id/ordem",    autenticarJWT, autorizar("ADMIN"), validar(S.ordemSchema), parceiroCtrl.alterarOrdem);

// ════════════════════════════════════════════════════════════
// TURISTAS — /api/turistas
// ════════════════════════════════════════════════════════════
router.get ("/turistas",             autenticarJWT, autorizar("ADMIN"), turistaCtrl.listar);
router.get ("/turistas/:id",         autenticarJWT, autorizar("ADMIN"), turistaCtrl.buscarPorId);
router.post("/turistas",             validar(S.turistaSchema), turistaCtrl.criar); // Público no fluxo de reserva
router.put ("/turistas/:id",         autenticarJWT, autorizar("ADMIN"), validar(S.turistaSchema), turistaCtrl.atualizar);
router.get ("/turistas/:id/reservas", autenticarJWT, autorizar("ADMIN"), turistaCtrl.listarReservas);

// ════════════════════════════════════════════════════════════
// RESERVAS — /api/reservas
// ════════════════════════════════════════════════════════════
router.get  ("/reservas",                  autenticarJWT, autorizar("ADMIN"), reservaCtrl.listar);
router.get  ("/reservas/:id",              autenticarJWT, autorizar("ADMIN"), reservaCtrl.buscarPorId);
router.post ("/reservas",                  validar(S.reservaCreateSchema), reservaCtrl.criar);
router.get  ("/reservas/consulta/:token",  reservaCtrl.consultarPorToken);
router.patch("/reservas/:id/cancelar",     autenticarJWT, autorizar("ADMIN"), reservaCtrl.cancelar);
router.post ("/reservas/:id/pagamento",    validar(S.pagamentoSchema), reservaCtrl.iniciarPagamento);
// Nota: O Webhook (/pagamento/webhook) NÃO fica aqui. Ele é tratado no server.js
// para lidar com o express.raw() antes do express.json() global.
router.get  ("/reservas/:id/voucher",      autenticarJWT, autorizar("ADMIN", "GUIA"), reservaCtrl.obterVoucher);

// ════════════════════════════════════════════════════════════
// SAÍDAS OPERACIONAIS — /api/saidas
// ════════════════════════════════════════════════════════════
router.get  ("/saidas",             autenticarJWT, autorizar("ADMIN"), saidaCtrl.listar);
router.get  ("/saidas/calendario",  autenticarJWT, autorizar("ADMIN"), saidaCtrl.calendario);
router.get  ("/saidas/:id",         autenticarJWT, autorizar("ADMIN", "GUIA"), pertenceASaida("params"), saidaCtrl.buscarPorId);
router.post ("/saidas",             autenticarJWT, autorizar("ADMIN"), validar(S.saidaSchema), saidaCtrl.criar);
router.put  ("/saidas/:id",         autenticarJWT, autorizar("ADMIN"), validar(S.saidaSchema), saidaCtrl.atualizar);
router.delete("/saidas/:id",        autenticarJWT, autorizar("ADMIN"), saidaCtrl.remover);
router.patch("/saidas/:id/guia",    autenticarJWT, autorizar("ADMIN"), validar(S.designarGuiaSchema), saidaCtrl.designarGuia);
router.patch("/saidas/:id/veiculo", autenticarJWT, autorizar("ADMIN"), validar(S.designarVeiculoSchema), saidaCtrl.designarVeiculo);
router.patch("/saidas/:id/status",  autenticarJWT, autorizar("ADMIN"), validar(S.statusSaidaSchema), saidaCtrl.alterarStatus);
router.get  ("/saidas/:id/reservas", autenticarJWT, autorizar("ADMIN", "GUIA"), pertenceASaida("params"), saidaCtrl.listarReservas);

// ════════════════════════════════════════════════════════════
// GUIAS — /api/guias
// ════════════════════════════════════════════════════════════
router.get  ("/guias",            autenticarJWT, autorizar("ADMIN"), guiaCtrl.listar);
router.get  ("/guias/me/saidas",  autenticarJWT, autorizar("GUIA"), guiaCtrl.minhasSaidas);
router.get  ("/guias/:id",        autenticarJWT, autorizar("ADMIN", "GUIA"), guiaCtrl.buscarPorId);
router.post ("/guias",            autenticarJWT, autorizar("ADMIN"), validar(S.guiaSchema), guiaCtrl.criar);
router.put  ("/guias/:id",        autenticarJWT, autorizar("ADMIN"), validar(S.guiaSchema), guiaCtrl.atualizar);
router.patch("/guias/:id/status", autenticarJWT, autorizar("ADMIN"), guiaCtrl.alterarStatus);

// ════════════════════════════════════════════════════════════
// VEÍCULOS — /api/veiculos
// ════════════════════════════════════════════════════════════
router.get   ("/veiculos",            autenticarJWT, autorizar("ADMIN"), veiculoCtrl.listar);
router.get   ("/veiculos/:id",        autenticarJWT, autorizar("ADMIN"), veiculoCtrl.buscarPorId);
router.post  ("/veiculos",            autenticarJWT, autorizar("ADMIN"), validar(S.veiculoSchema), veiculoCtrl.criar);
router.put   ("/veiculos/:id",        autenticarJWT, autorizar("ADMIN"), validar(S.veiculoSchema), veiculoCtrl.atualizar);
router.delete("/veiculos/:id",        autenticarJWT, autorizar("ADMIN"), veiculoCtrl.remover);
router.patch ("/veiculos/:id/status", autenticarJWT, autorizar("ADMIN"), veiculoCtrl.alterarStatus);
router.get   ("/veiculos/:id/saidas", autenticarJWT, autorizar("ADMIN"), veiculoCtrl.listarSaidas);

// ════════════════════════════════════════════════════════════
// CHECK-IN — /api/checkin
// ════════════════════════════════════════════════════════════
router.post("/checkin/validar",         autenticarJWT, autorizar("ADMIN", "GUIA"), pertenceASaida("body"), validar(S.validarVoucherSchema), checkinCtrl.validar);
router.post("/checkin/registrar",       autenticarJWT, autorizar("ADMIN", "GUIA"), pertenceASaida("body"), validar(S.registrarCheckinSchema), checkinCtrl.registrar);
router.get ("/checkin/saida/:saidaId",  autenticarJWT, autorizar("ADMIN", "GUIA"), pertenceASaida("params"), checkinCtrl.listarPresentes);
router.get ("/checkin/voucher/:codigo", autenticarJWT, autorizar("ADMIN", "GUIA"), checkinCtrl.consultarVoucher);

// ════════════════════════════════════════════════════════════
// FINANCEIRO — /api/financeiro
// ════════════════════════════════════════════════════════════
router.get   ("/financeiro/transacoes",                autenticarJWT, autorizar("ADMIN"), financeiroCtrl.listarTransacoes);
router.post  ("/financeiro/transacoes",                autenticarJWT, autorizar("ADMIN"), validar(S.transacaoSchema), financeiroCtrl.criarTransacao);
router.get   ("/financeiro/transacoes/:id",            autenticarJWT, autorizar("ADMIN"), financeiroCtrl.buscarTransacao);
router.put   ("/financeiro/transacoes/:id",            autenticarJWT, autorizar("ADMIN"), validar(S.transacaoSchema), financeiroCtrl.atualizarTransacao);
router.delete("/financeiro/transacoes/:id",            autenticarJWT, autorizar("ADMIN"), financeiroCtrl.removerTransacao);
router.get   ("/financeiro/resumo",                    autenticarJWT, autorizar("ADMIN"), financeiroCtrl.resumo);
router.get   ("/financeiro/resultado/saida/:saidaId",  autenticarJWT, autorizar("ADMIN"), financeiroCtrl.resultadoSaida);
router.get   ("/financeiro/relatorios",                autenticarJWT, autorizar("ADMIN"), financeiroCtrl.relatorios);

// ════════════════════════════════════════════════════════════
// DASHBOARD — /api/dashboard
// ════════════════════════════════════════════════════════════
router.get("/dashboard/resumo",     autenticarJWT, autorizar("ADMIN"), dashboardCtrl.resumo);
router.get("/dashboard/vendas",     autenticarJWT, autorizar("ADMIN"), dashboardCtrl.vendas);
router.get("/dashboard/reservas",   autenticarJWT, autorizar("ADMIN"), dashboardCtrl.reservas);
router.get("/dashboard/saidas",     autenticarJWT, autorizar("ADMIN"), dashboardCtrl.proximasSaidas);
router.get("/dashboard/ocupacao",   autenticarJWT, autorizar("ADMIN"), dashboardCtrl.ocupacao);
router.get("/dashboard/financeiro", autenticarJWT, autorizar("ADMIN"), dashboardCtrl.financeiro);

export default router;