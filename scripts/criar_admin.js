// scripts/criar-admin.js
import { prisma } from "../src/prisma.js";
import { hashSenha } from "../src/auth.js";

async function criarAdmin() {
  const email = "admin@pedrafurada.com";
  const senhaPura = "12345678";

  console.log("🔐 Gerando hash da senha...");
  const senhaHash = await hashSenha(senhaPura);

  console.log("🗄️  Inserindo Admin no banco...");
  const admin = await prisma.usuario.upsert({
    where: { email },
    update: { senhaHash, ativo: true },
    create: {
      nome: "Admin Teste",
      email,
      senhaHash,
      perfil: "ADMIN",
      ativo: true,
    },
  });

  console.log("✅ Admin criado/atualizado com sucesso!");
  console.log(`📧 Email: ${admin.email}`);
  console.log(`🔑 Senha: ${senhaPura}`);
  
  await prisma.$disconnect();
}

criarAdmin().catch((err) => {
  console.error("❌ Erro ao criar admin:", err);
  process.exit(1);
});