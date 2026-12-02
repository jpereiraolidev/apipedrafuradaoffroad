// scripts/testerotas.js
// Execute com: node scripts/testerotas.js
// O servidor precisa estar rodando em outro terminal (npm run dev)

// Cores para o terminal
const C = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
};

let tokenAdmin = "";
let turistaId = "";
let destinoId = "";
let pacoteId = "";
let saidaId = "";
let reservaId = "";

async function request(method, path, body = null, token = null) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);

  // Healthcheck fica fora do /api
  const url = path === "/healthz"
    ? "http://localhost:3000/healthz"
    : `http://localhost:3000/api${path}`;

  try {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));

    const statusColor = res.ok ? C.green : C.red;
    // Imprime um resumo limpo no terminal
    const preview = JSON.stringify(data).substring(0, 100);
    console.log(`${statusColor}[${res.status}]${C.reset} ${method} ${path} -> ${preview}...`);

    return { status: res.status, ok: res.ok, data };
  } catch (err) {
    console.log(`${C.red}[ERRO DE REDE]${C.reset} ${method} ${path} -> ${err.message}`);
    return { status: 0, ok: false, data: null };
  }
}

async function rodarTestes() {
  console.log(`\n${C.bold}${C.cyan}═══ INICIANDO TESTES DA API ═══${C.reset}\n`);

  // 1. Healthcheck (Público)
  console.log(`${C.yellow}▶ 1. Testando Healthcheck...${C.reset}`);
  await request("GET", "/healthz");

  // 2. Login Admin
  console.log(`\n${C.yellow}▶ 2. Login Admin...${C.reset}`);
  const login = await request("POST", "/auth/login", {
    email: "admin@pedrafurada.com",
    senha: "12345678",
  });
  
  if (login.ok) {
    tokenAdmin = login.data.accessToken;
  } else {
    console.log(`${C.red}❌ Login falhou. Abortando testes.${C.reset}`);
    return;
  }

  // 3. Consultar /me
  console.log(`\n${C.yellow}▶ 3. Consultar /auth/me...${C.reset}`);
  await request("GET", "/auth/me", null, tokenAdmin);

  // 4. Criar Destino (Admin)
  console.log(`\n${C.yellow}▶ 4. Criar Destino...${C.reset}`);
  const dest = await request("POST", "/destinos", {
    nome: "Pedra Furada",
    descricao: "Ponto turístico famoso",
    ativo: true,
  }, tokenAdmin);
  if (dest.ok) destinoId = dest.data.id;

  // 5. Listar Destinos (Público)
  console.log(`\n${C.yellow}▶ 5. Listar Destinos (Público)...${C.reset}`);
  await request("GET", "/destinos");

  // 6. Criar Pacote (Admin)
  console.log(`\n${C.yellow}▶ 6. Criar Pacote...${C.reset}`);
  const pac = await request("POST", "/pacotes", {
    nome: "Trilha Aventura",
    descricao: "Passeio radical",
    preco: 150.0,
    vagasMaximas: 10,
    publicado: true,
  }, tokenAdmin);
  if (pac.ok) pacoteId = pac.data.id;

  // 7. Criar Saída Operacional (Admin)
  console.log(`\n${C.yellow}▶ 7. Criar Saída Operacional...${C.reset}`);
  const saida = await request("POST", "/saidas", {
    pacoteId: pacoteId,
    inicio: new Date().toISOString(),
    fim: new Date(Date.now() + 86400000).toISOString(),
    status: "AGENDADA",
  }, tokenAdmin);
  if (saida.ok) saidaId = saida.data.id;

  // 8. Criar Turista (Público)
  console.log(`\n${C.yellow}▶ 8. Criar Turista...${C.reset}`);
  const tur = await request("POST", "/turistas", {
    nome: "João Teste",
    email: "joao@teste.com",
    telefone: "11999999999",
    documento: "12345678900",
  });
  if (tur.ok) turistaId = tur.data.id;

  // 9. Criar Reserva
  console.log(`\n${C.yellow}▶ 9. Criar Reserva...${C.reset}`);
  const res = await request("POST", "/reservas", {
    turistaId: turistaId,
    saidaId: saidaId,
    quantidadePassageiros: 2,
  });
  
  if (res.ok) {
    reservaId = res.data.id;
    // 10. Consultar Reserva por Token (Público)
    console.log(`\n${C.yellow}▶ 10. Consultar Reserva por Token...${C.reset}`);
    await request("GET", `/reservas/consulta/${res.data.tokenConsulta}`);
  }

  // 11. Testar Rota Protegida SEM Token (Deve dar 401)
  console.log(`\n${C.yellow}▶ 11. Acessar rota protegida sem token (Esperado: 401)...${C.reset}`);
  await request("GET", "/reservas");

  // 12. Testar Rota Protegida COM Token (Deve dar 200)
  console.log(`\n${C.yellow}▶ 12. Listar Reservas com Token Admin (Esperado: 200)...${C.reset}`);
  await request("GET", "/reservas", null, tokenAdmin);

  console.log(`\n${C.bold}${C.cyan}═══ FIM DOS TESTES ═══${C.reset}\n`);
}

rodarTestes();