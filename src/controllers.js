// src/controllers.js
import { prisma } from "./prisma.js";
import * as authService from "./auth.js";
import { AppError } from "./middlewares.js";
import { randomUUID } from "node:crypto";

// ════════════════════════════════════════════════════════════
// AUTH CONTROLLER
// ════════════════════════════════════════════════════════════
export const authCtrl = {
  async login(req, res) {
    const { email, senha } = req.dados.body;
    const usuario = await authService.autenticarCredenciais(email, senha);
    
    const accessToken = authService.gerarAccessToken(usuario);
    const { token: refreshToken } = await authService.gerarRefreshToken(usuario.id);

    res.json({ 
      accessToken, 
      refreshToken, 
      usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil } 
    });
  },

  async refresh(req, res) {
    const { refreshToken } = req.dados.body;
    const tokens = await authService.rotacionarRefreshToken(refreshToken);
    res.json(tokens);
  },

  async logout(req, res) {
    const { refreshToken } = req.body;
    if (refreshToken) await authService.revogarRefreshToken(refreshToken);
    res.status(204).send();
  },

  async me(req, res) {
    const usuario = await prisma.usuario.findUnique({
      where: { id: req.usuario.id },
      select: { id: true, nome: true, email: true, perfil: true, guiaId: true },
    });
    if (!usuario) throw new AppError("Usuário não encontrado", 404);
    res.json(usuario);
  },

  async alterarSenha(req, res) {
    const { senhaAtual, novaSenha } = req.dados.body;
    await authService.alterarSenha(req.usuario.id, senhaAtual, novaSenha);
    res.status(204).send();
  },
};

// ════════════════════════════════════════════════════════════
// DESTINOS
// ════════════════════════════════════════════════════════════
export const destinoCtrl = {
  async listar(req, res) { res.json(await prisma.destino.findMany({ where: { ativo: true } })); },
  async buscarPorId(req, res) {
    const item = await prisma.destino.findUnique({ where: { id: req.params.id } });
    if (!item || !item.ativo) throw new AppError("Não encontrado", 404);
    res.json(item);
  },
  async criar(req, res) { res.status(201).json(await prisma.destino.create({ data: req.dados.body })); },
  async atualizar(req, res) { res.json(await prisma.destino.update({ where: { id: req.params.id }, data: req.dados.body })); },
  async remover(req, res) { await prisma.destino.update({ where: { id: req.params.id }, data: { ativo: false } }); res.status(204).send(); },
};

// ════════════════════════════════════════════════════════════
// PACOTES
// ════════════════════════════════════════════════════════════
export const pacoteCtrl = {
  async listar(req, res) { res.json(await prisma.pacote.findMany({ where: { publicado: true } })); },
  async buscarPorId(req, res) {
    const item = await prisma.pacote.findUnique({ where: { id: req.params.id }, include: { destinos: true } });
    if (!item) throw new AppError("Pacote não encontrado", 404);
    res.json(item);
  },
  async criar(req, res) { res.status(201).json(await prisma.pacote.create({ data: req.dados.body })); },
  async atualizar(req, res) { res.json(await prisma.pacote.update({ where: { id: req.params.id }, data: req.dados.body })); },
  async remover(req, res) { await prisma.pacote.delete({ where: { id: req.params.id } }); res.status(204).send(); },
  async associarDestinos(req, res) {
    const { destinosIds } = req.dados.body;
    const pacote = await prisma.pacote.update({
      where: { id: req.params.id },
      data: { destinos: { set: destinosIds.map(id => ({ id })) } },
    });
    res.json(pacote);
  },
  async publicar(req, res) {
    const pacote = await prisma.pacote.findUnique({ where: { id: req.params.id } });
    res.json(await prisma.pacote.update({ where: { id: req.params.id }, data: { publicado: !pacote.publicado } }));
  },
};

// ════════════════════════════════════════════════════════════
// PARCEIROS
// ════════════════════════════════════════════════════════════
export const parceiroCtrl = {
  async listar(req, res) { res.json(await prisma.parceiro.findMany({ where: { ativo: true }, orderBy: { ordem: 'asc' } })); },
  async buscarPorSlug(req, res) {
    const item = await prisma.parceiro.findUnique({ where: { slug: req.params.slug } });
    if (!item || !item.ativo) throw new AppError("Parceiro não encontrado", 404);
    res.json(item);
  },
  async criar(req, res) { res.status(201).json(await prisma.parceiro.create({ data: req.dados.body })); },
  async atualizar(req, res) { res.json(await prisma.parceiro.update({ where: { id: req.params.id }, data: req.dados.body })); },
  async remover(req, res) { await prisma.parceiro.delete({ where: { id: req.params.id } }); res.status(204).send(); },
  async alterarStatus(req, res) { res.json(await prisma.parceiro.update({ where: { id: req.params.id }, data: { ativo: req.body.ativo } })); },
  async alterarDestaque(req, res) { res.json(await prisma.parceiro.update({ where: { id: req.params.id }, data: { destaque: req.body.destaque } })); },
  async alterarOrdem(req, res) { res.json(await prisma.parceiro.update({ where: { id: req.params.id }, data: { ordem: req.dados.body.ordem } })); },
};

// ════════════════════════════════════════════════════════════
// TURISTAS
// ════════════════════════════════════════════════════════════
export const turistaCtrl = {
  async listar(req, res) { res.json(await prisma.turista.findMany()); },
  async buscarPorId(req, res) { 
    const item = await prisma.turista.findUnique({ where: { id: req.params.id } });
    if (!item) throw new AppError("Turista não encontrado", 404);
    res.json(item); 
  },
  async criar(req, res) { res.status(201).json(await prisma.turista.create({ data: req.dados.body })); },
  async atualizar(req, res) { res.json(await prisma.turista.update({ where: { id: req.params.id }, data: req.dados.body })); },
  async listarReservas(req, res) { res.json(await prisma.reserva.findMany({ where: { turistaId: req.params.id } })); },
};

// ════════════════════════════════════════════════════════════
// RESERVAS
// ════════════════════════════════════════════════════════════
export const reservaCtrl = {
  async listar(req, res) { res.json(await prisma.reserva.findMany({ include: { turista: true } })); },
  async buscarPorId(req, res) { 
    const item = await prisma.reserva.findUnique({ where: { id: req.params.id }, include: { turista: true, pagamentos: true } });
    if (!item) throw new AppError("Reserva não encontrada", 404);
    res.json(item); 
  },
  async criar(req, res) {
    const { turistaId, saidaId, quantidadePassageiros } = req.dados.body;
    const saida = await prisma.saidaOperacional.findUnique({
      where: { id: saidaId }, include: { pacote: true, reservas: { where: { status: 'CONFIRMADA' } } }
    });
    if (!saida) throw new AppError("Saída não encontrada", 404);
    const ocupadas = saida.reservas.reduce((acc, r) => acc + r.quantidadePassageiros, 0);
    if (ocupadas + quantidadePassageiros > saida.pacote.vagasMaximas) throw new AppError("Vagas esgotadas", 400);

    const reserva = await prisma.reserva.create({
      data: {
        turistaId, saidaId, quantidadePassageiros,
        tokenConsulta: randomUUID(),
        status: "AGUARDANDO_PAGAMENTO",
      }
    });
    res.status(201).json(reserva);
  },
  async consultarPorToken(req, res) {
    const item = await prisma.reserva.findUnique({ where: { tokenConsulta: req.params.token }, include: { saida: { include: { pacote: true } } } });
    if (!item) throw new AppError("Reserva não encontrada", 404);
    res.json({ status: item.status, pacote: item.saida.pacote.nome });
  },
  async cancelar(req, res) { res.json(await prisma.reserva.update({ where: { id: req.params.id }, data: { status: "CANCELADA" } })); },
  async iniciarPagamento(req, res) {
    const { metodo } = req.dados.body;
    const pagamento = await prisma.pagamento.create({
      data: { reservaId: req.params.id, valor: 100.00, status: "PENDENTE", metodo, gatewayId: randomUUID() }
    });
    res.json({ checkoutUrl: `https://gateway.fake/checkout/${pagamento.gatewayId}` });
  },
  async webhookPagamento(req, res) { // <--- ESSA É A FUNÇÃO DO WEBHOOK
    const payload = req.webhookPayload;
    await prisma.pagamento.update({ where: { gatewayId: payload.id }, data: { status: payload.status } });
    if (payload.status === 'APROVADO') {
      await prisma.reserva.update({ where: { id: payload.reservaId }, data: { status: 'CONFIRMADA' } });
      await prisma.voucher.create({ data: { reservaId: payload.reservaId, codigo: randomUUID().slice(0, 8).toUpperCase() } });
    }
    res.status(200).send("OK");
  },
  async obterVoucher(req, res) {
    const voucher = await prisma.voucher.findUnique({ where: { reservaId: req.params.id } });
    if (!voucher) throw new AppError("Voucher não disponível", 404);
    res.json(voucher);
  }
};

// ════════════════════════════════════════════════════════════
// SAÍDAS OPERACIONAIS
// ════════════════════════════════════════════════════════════
export const saidaCtrl = {
  async listar(req, res) { res.json(await prisma.saidaOperacional.findMany({ include: { pacote: true, guia: true } })); },
  async calendario(req, res) { res.json(await prisma.saidaOperacional.findMany({ where: { status: "AGENDADA" } })); },
  async buscarPorId(req, res) {
    const item = await prisma.saidaOperacional.findUnique({ where: { id: req.params.id }, include: { reservas: true, guia: true, veiculo: true } });
    if (!item) throw new AppError("Saída não encontrada", 404);
    res.json(item);
  },
  async criar(req, res) { res.status(201).json(await prisma.saidaOperacional.create({ data: req.dados.body })); },
  async atualizar(req, res) { res.json(await prisma.saidaOperacional.update({ where: { id: req.params.id }, data: req.dados.body })); },
  async remover(req, res) { await prisma.saidaOperacional.delete({ where: { id: req.params.id } }); res.status(204).send(); },
  async designarGuia(req, res) { res.json(await prisma.saidaOperacional.update({ where: { id: req.params.id }, data: { guiaId: req.dados.body.guiaId } })); },
  async designarVeiculo(req, res) { res.json(await prisma.saidaOperacional.update({ where: { id: req.params.id }, data: { veiculoId: req.dados.body.veiculoId } })); },
  async alterarStatus(req, res) { res.json(await prisma.saidaOperacional.update({ where: { id: req.params.id }, data: { status: req.dados.body.status } })); },
  async listarReservas(req, res) { res.json(await prisma.reserva.findMany({ where: { saidaId: req.params.id, status: "CONFIRMADA" }, include: { turista: true } })); },
};

// ════════════════════════════════════════════════════════════
// GUIAS
// ════════════════════════════════════════════════════════════
export const guiaCtrl = {
  async listar(req, res) { res.json(await prisma.guia.findMany()); },
  async minhasSaidas(req, res) { res.json(await prisma.saidaOperacional.findMany({ where: { guiaId: req.usuario.guiaId } })); },
  async buscarPorId(req, res) {
    if (req.usuario.perfil === "GUIA" && req.usuario.guiaId !== req.params.id) throw new AppError("Acesso negado", 403);
    const item = await prisma.guia.findUnique({ where: { id: req.params.id } });
    if (!item) throw new AppError("Guia não encontrado", 404);
    res.json(item); 
  },
  async criar(req, res) { res.status(201).json(await prisma.guia.create({ data: req.dados.body })); },
  async atualizar(req, res) { res.json(await prisma.guia.update({ where: { id: req.params.id }, data: req.dados.body })); },
  async alterarStatus(req, res) { res.json(await prisma.guia.update({ where: { id: req.params.id }, data: { ativo: req.body.ativo } })); },
};

// ════════════════════════════════════════════════════════════
// VEÍCULOS
// ════════════════════════════════════════════════════════════
export const veiculoCtrl = {
  async listar(req, res) { res.json(await prisma.veiculo.findMany()); },
  async buscarPorId(req, res) { res.json(await prisma.veiculo.findUnique({ where: { id: req.params.id } })); },
  async criar(req, res) { res.status(201).json(await prisma.veiculo.create({ data: req.dados.body })); },
  async atualizar(req, res) { res.json(await prisma.veiculo.update({ where: { id: req.params.id }, data: req.dados.body })); },
  async remover(req, res) { await prisma.veiculo.delete({ where: { id: req.params.id } }); res.status(204).send(); },
  async alterarStatus(req, res) { res.json(await prisma.veiculo.update({ where: { id: req.params.id }, data: { ativo: req.body.ativo } })); },
  async listarSaidas(req, res) { res.json(await prisma.saidaOperacional.findMany({ where: { veiculoId: req.params.id } })); },
};

// ════════════════════════════════════════════════════════════
// CHECK-IN
// ════════════════════════════════════════════════════════════
export const checkinCtrl = {
  async validar(req, res) {
    const { codigo } = req.dados.body;
    const voucher = await prisma.voucher.findUnique({ where: { codigo }, include: { reserva: true } });
    if (!voucher) throw new AppError("Voucher inválido", 404);
    if (voucher.usadoEm) throw new AppError("Voucher já utilizado", 400);
    if (voucher.reserva.status !== "CONFIRMADA") throw new AppError("Pagamento não confirmado", 400);
    res.json({ valido: true, turista: voucher.reserva.turistaId });
  },
  async registrar(req, res) {
    const { codigo } = req.dados.body;
    const voucher = await prisma.voucher.findUnique({ where: { codigo } });
    if (!voucher || voucher.usadoEm) throw new AppError("Inválido ou já usado", 400);
    await prisma.voucher.update({
      where: { id: voucher.id },
      data: { usadoEm: new Date(), usadoPorId: req.usuario.id }
    });
    res.json({ ok: true });
  },
  async listarPresentes(req, res) {
    res.json(await prisma.voucher.findMany({ where: { reserva: { saidaId: req.params.saidaId }, usadoEm: { not: null } } }));
  },
  async consultarVoucher(req, res) {
    res.json(await prisma.voucher.findUnique({ where: { codigo: req.params.codigo }, include: { reserva: true } }));
  },
};

// ════════════════════════════════════════════════════════════
// FINANCEIRO
// ════════════════════════════════════════════════════════════
export const financeiroCtrl = {
  async listarTransacoes(req, res) { res.json(await prisma.transacao.findMany()); },
  async criarTransacao(req, res) { res.status(201).json(await prisma.transacao.create({ data: req.dados.body })); },
  async buscarTransacao(req, res) { res.json(await prisma.transacao.findUnique({ where: { id: req.params.id } })); },
  async atualizarTransacao(req, res) { res.json(await prisma.transacao.update({ where: { id: req.params.id }, data: req.dados.body })); },
  async removerTransacao(req, res) { await prisma.transacao.delete({ where: { id: req.params.id } }); res.status(204).send(); },
  async resumo(req, res) { res.json({ total: 0 }); },
  async resultadoSaida(req, res) { res.json({ receita: 0, despesa: 0, saldo: 0 }); },
  async relatorios(req, res) { res.json([]); },
};

// ════════════════════════════════════════════════════════════
// DASHBOARD
// ════════════════════════════════════════════════════════════
export const dashboardCtrl = {
  async resumo(req, res) { res.json({}); },
  async vendas(req, res) { res.json([]); },
  async reservas(req, res) { res.json({ pendentes: 0, confirmadas: 0 }); },
  async proximasSaidas(req, res) { res.json([]); },
  async ocupacao(req, res) { res.json([]); },
  async financeiro(req, res) { res.json({}); },
};