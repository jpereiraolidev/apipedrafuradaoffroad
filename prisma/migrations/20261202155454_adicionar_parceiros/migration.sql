-- CreateTable
CREATE TABLE "Parceiro" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "categoria" TEXT,
    "logoUrl" TEXT,
    "imagemUrl" TEXT,
    "siteUrl" TEXT,
    "instagramUrl" TEXT,
    "facebookUrl" TEXT,
    "whatsapp" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "endereco" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "destaque" BOOLEAN NOT NULL DEFAULT false,
    "ordemExibicao" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Parceiro_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Parceiro_slug_key" ON "Parceiro"("slug");

-- CreateIndex
CREATE INDEX "Parceiro_ativo_ordemExibicao_idx" ON "Parceiro"("ativo", "ordemExibicao");

-- CreateIndex
CREATE INDEX "Parceiro_destaque_idx" ON "Parceiro"("destaque");

-- CreateIndex
CREATE INDEX "Parceiro_categoria_idx" ON "Parceiro"("categoria");
