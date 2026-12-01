const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { q } = require('./db');
const { wrap } = require('./utils');

const app = express();
fs.mkdirSync(path.join(__dirname, '../uploads'), { recursive: true });
app.use(cors());
app.use(express.json({ limit: '6mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', wrap(async (_req, res) => {
  await q('SELECT 1');
  res.json({ status: 'ok', banco: 'conectado' });
}));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/locais', require('./routes/locais'));
app.use('/api', require('./routes/catalogos'));
app.use('/api/recomendacao', require('./routes/recomendacao'));
app.use('/api/ocorrencias', require('./routes/ocorrencias'));
app.use('/api/painel', require('./routes/painel'));
app.use('/api', (_req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));

// Front-end estático (mesma origem da API)
app.use(express.static(path.join(__dirname, '../../frontend')));

// eslint-disable-next-line no-unused-vars
app.use((e, _req, res, _next) => {
  const mapa = { 23505: [409, 'Registro já existe'], 23514: [400, 'Dados inválidos'], 23503: [400, 'Referência inválida'], '22P02': [400, 'Formato inválido'], 22007: [400, 'Data ou hora inválida'], 22008: [400, 'Data ou hora inválida'] }[e.code];
  if (mapa) return res.status(mapa[0]).json({ erro: mapa[1] });
  if (e.type === 'entity.too.large') return res.status(413).json({ erro: 'Arquivo muito grande' });
  console.error(e);
  res.status(500).json({ erro: 'Erro interno do servidor' });
});
module.exports = app;
