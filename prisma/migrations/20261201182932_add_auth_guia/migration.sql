/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `Guia` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `email` to the `Guia` table without a default value. This is not possible if the table is not empty.
  - Added the required column `senha` to the `Guia` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Guia" ADD COLUMN     "email" TEXT NOT NULL,
ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'GUIA',
ADD COLUMN     "senha" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Guia_email_key" ON "Guia"("email");

-- CreateIndex
CREATE INDEX "Guia_email_idx" ON "Guia"("email");

-- CreateIndex
CREATE INDEX "Reserva_statusCheckIn_idx" ON "Reserva"("statusCheckIn");

-- CreateIndex
CREATE INDEX "Reserva_saidaId_idx" ON "Reserva"("saidaId");

-- CreateIndex
CREATE INDEX "Reserva_turistaId_idx" ON "Reserva"("turistaId");

-- CreateIndex
CREATE INDEX "Reserva_guiaValidadorId_idx" ON "Reserva"("guiaValidadorId");

-- CreateIndex
CREATE INDEX "Reserva_codigoVoucher_idx" ON "Reserva"("codigoVoucher");

-- CreateIndex
CREATE INDEX "Reserva_statusPagamento_idx" ON "Reserva"("statusPagamento");

-- CreateIndex
CREATE INDEX "SaidaOperacional_dataInicio_idx" ON "SaidaOperacional"("dataInicio");

-- CreateIndex
CREATE INDEX "SaidaOperacional_guiaId_idx" ON "SaidaOperacional"("guiaId");

-- CreateIndex
CREATE INDEX "SaidaOperacional_pacoteId_idx" ON "SaidaOperacional"("pacoteId");

-- CreateIndex
CREATE INDEX "TransacaoFinanceira_tipo_idx" ON "TransacaoFinanceira"("tipo");

-- CreateIndex
CREATE INDEX "TransacaoFinanceira_data_idx" ON "TransacaoFinanceira"("data");

-- CreateIndex
CREATE INDEX "TransacaoFinanceira_reservaId_idx" ON "TransacaoFinanceira"("reservaId");

-- CreateIndex
CREATE INDEX "TransacaoFinanceira_saidaId_idx" ON "TransacaoFinanceira"("saidaId");

-- CreateIndex
CREATE INDEX "Turista_documento_idx" ON "Turista"("documento");
