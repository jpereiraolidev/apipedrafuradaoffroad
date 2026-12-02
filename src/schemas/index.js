import { z } from "zod";

export const loginSchema = z.object({ body: z.object({ email: z.string().email(), senha: z.string() }) });
export const refreshSchema = z.object({ body: z.object({ refreshToken: z.string() }) });
export const alterarSenhaSchema = z.object({ body: z.object({ senhaAtual: z.string(), novaSenha: z.string().min(8) }) });

const generic = z.object({ body: z.any(), params: z.any().optional(), query: z.any().optional() });

export const destinoSchema = generic;
export const pacoteSchema = generic;
export const pacoteDestinosSchema = generic;
export const parceiroSchema = generic;
export const ordemSchema = generic;
export const turistaSchema = generic;
export const reservaCreateSchema = generic;
export const pagamentoSchema = generic;
export const saidaSchema = generic;
export const designarGuiaSchema = generic;
export const designarVeiculoSchema = generic;
export const statusSaidaSchema = generic;
export const guiaSchema = generic;
export const veiculoSchema = generic;
export const validarVoucherSchema = generic;
export const registrarCheckinSchema = generic;
export const transacaoSchema = generic;