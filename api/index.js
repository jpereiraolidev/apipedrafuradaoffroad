// api/index.js
// Entrypoint serverless da Vercel.
// Encaminha TODAS as requisições para o app Express definido em server.js.

import app from "../server.js";

export default app;