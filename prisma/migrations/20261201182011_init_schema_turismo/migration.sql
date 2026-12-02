-- CreateTable
CREATE TABLE "Destino" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "dificuldade" TEXT NOT NULL,

    CONSTRAINT "Destino_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pacote" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valorPorPessoa" DECIMAL(10,2) NOT NULL,
    "duracaoDias" INTEGER NOT NULL,
    "vagasMaximas" INTEGER NOT NULL,

    CONSTRAINT "Pacote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Guia" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "credencialICMBio" TEXT NOT NULL,
    "valorDiaria" DECIMAL(10,2) NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Guia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Veiculo" (
    "id" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "placa" TEXT NOT NULL,
    "capacidadePassageiros" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DISPONIVEL',

    CONSTRAINT "Veiculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SaidaOperacional" (
    "id" TEXT NOT NULL,
    "dataInicio" TIMESTAMP(3) NOT NULL,
    "dataFim" TIMESTAMP(3) NOT NULL,
    "pacoteId" TEXT NOT NULL,
    "guiaId" TEXT,
    "veiculoId" TEXT,

    CONSTRAINT "SaidaOperacional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Turista" (
    "id" TEXT NOT NULL,
    "nomeCompleto" TEXT NOT NULL,
    "documento" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "restricoesMedicas" TEXT,

    CONSTRAINT "Turista_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reserva" (
    "id" TEXT NOT NULL,
    "codigoVoucher" TEXT NOT NULL,
    "statusPagamento" TEXT NOT NULL DEFAULT 'PENDENTE',
    "metodoPagamento" TEXT,
    "valorTotal" DECIMAL(10,2) NOT NULL,
    "gatewayTransactionId" TEXT,
    "statusCheckIn" TEXT NOT NULL DEFAULT 'PENDENTE',
    "dataCheckIn" TIMESTAMP(3),
    "guiaValidadorId" TEXT,
    "turistaId" TEXT NOT NULL,
    "saidaId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Reserva_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransacaoFinanceira" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reservaId" TEXT,
    "saidaId" TEXT,

    CONSTRAINT "TransacaoFinanceira_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_DestinoToPacote" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_DestinoToPacote_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Guia_credencialICMBio_key" ON "Guia"("credencialICMBio");

-- CreateIndex
CREATE UNIQUE INDEX "Veiculo_placa_key" ON "Veiculo"("placa");

-- CreateIndex
CREATE UNIQUE INDEX "Turista_documento_key" ON "Turista"("documento");

-- CreateIndex
CREATE UNIQUE INDEX "Reserva_codigoVoucher_key" ON "Reserva"("codigoVoucher");

-- CreateIndex
CREATE INDEX "_DestinoToPacote_B_index" ON "_DestinoToPacote"("B");

-- AddForeignKey
ALTER TABLE "SaidaOperacional" ADD CONSTRAINT "SaidaOperacional_pacoteId_fkey" FOREIGN KEY ("pacoteId") REFERENCES "Pacote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaidaOperacional" ADD CONSTRAINT "SaidaOperacional_guiaId_fkey" FOREIGN KEY ("guiaId") REFERENCES "Guia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaidaOperacional" ADD CONSTRAINT "SaidaOperacional_veiculoId_fkey" FOREIGN KEY ("veiculoId") REFERENCES "Veiculo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_guiaValidadorId_fkey" FOREIGN KEY ("guiaValidadorId") REFERENCES "Guia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_turistaId_fkey" FOREIGN KEY ("turistaId") REFERENCES "Turista"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_saidaId_fkey" FOREIGN KEY ("saidaId") REFERENCES "SaidaOperacional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransacaoFinanceira" ADD CONSTRAINT "TransacaoFinanceira_reservaId_fkey" FOREIGN KEY ("reservaId") REFERENCES "Reserva"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransacaoFinanceira" ADD CONSTRAINT "TransacaoFinanceira_saidaId_fkey" FOREIGN KEY ("saidaId") REFERENCES "SaidaOperacional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DestinoToPacote" ADD CONSTRAINT "_DestinoToPacote_A_fkey" FOREIGN KEY ("A") REFERENCES "Destino"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DestinoToPacote" ADD CONSTRAINT "_DestinoToPacote_B_fkey" FOREIGN KEY ("B") REFERENCES "Pacote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
