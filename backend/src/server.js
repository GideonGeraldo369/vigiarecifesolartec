require('./config');
const app = require('./app');
const { q } = require('./db');
const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Vigia Recife em http://localhost:${PORT}`);
  try { await q('SELECT 1'); console.log('Banco de dados conectado.'); }
  catch (e) { console.error('ERRO ao conectar no banco:', e.message, '\nConfira o DATABASE_URL no arquivo .env'); }
});
