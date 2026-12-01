const r = require('express').Router();
const { q } = require('../db');
const { wrap } = require('../utils');

// GET /api/catalogos -> categorias, perfis de passeio, tipos de local e semáforo
r.get('/catalogos', wrap(async (_req, res) => {
  const [categorias, perfis, tipos, status] = await Promise.all([
    q('SELECT id,codigo,nome,icone FROM categorias_ocorrencia ORDER BY ordem'),
    q('SELECT id,codigo,nome FROM perfis_passeio ORDER BY id'),
    q('SELECT id,codigo,nome FROM tipos_local ORDER BY id'),
    q('SELECT codigo,nome,emoji,cor_hex,nota_min,nota_max FROM niveis_status ORDER BY gravidade DESC')]);
  res.json({ categorias: categorias.rows, perfis: perfis.rows, tipos: tipos.rows, status: status.rows });
}));
module.exports = r;
