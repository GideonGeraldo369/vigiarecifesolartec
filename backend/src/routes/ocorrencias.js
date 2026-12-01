const r = require('express').Router();
const fs = require('fs');
const path = require('path');
const { q, pool } = require('../db');
const { wrap } = require('../utils');
const { opcional, exigir } = require('../middleware/auth');
const SIT = ['recebida', 'em_analise', 'encaminhada', 'resolvida', 'descartada'];

// POST /api/ocorrencias { categoria, descricao, local_id | (latitude,longitude), foto?: dataURL }
r.post('/', opcional, wrap(async (req, res) => {
  const { categoria, descricao, local_id, latitude, longitude, foto } = req.body;
  if (!categoria || !descricao || descricao.trim().length < 5) return res.status(400).json({ erro: 'Informe a categoria e descreva o que você observou' });
  const temGeo = latitude != null && longitude != null;
  let lid = local_id;
  if (!lid && temGeo) lid = (await q('SELECT local_id FROM fn_local_mais_proximo($1::float8,$2::float8,$3::int)', [latitude, longitude, 3000])).rows[0]?.local_id;
  if (!lid) return res.status(400).json({ erro: 'Escolha o local ou permita o uso da sua localização' });
  const c = (await q('SELECT id,orgao_id FROM categorias_ocorrencia WHERE codigo=$1', [categoria])).rows[0];
  if (!c) return res.status(400).json({ erro: 'Categoria inválida' });
  const o = (await q(`INSERT INTO ocorrencias (local_id,categoria_id,usuario_id,orgao_id,descricao,latitude,longitude)
      VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id,protocolo,situacao,criado_em`,
    [lid, c.id, req.user?.id || null, c.orgao_id, descricao.trim(), temGeo ? latitude : null, temGeo ? longitude : null])).rows[0];
  const m = /^data:(image\/(png|jpe?g|webp));base64,([A-Za-z0-9+/=]+)$/.exec(foto || '');
  if (m) {
    const buf = Buffer.from(m[3], 'base64');
    const nome = `${o.protocolo}.${m[2] === 'jpeg' ? 'jpg' : m[2]}`;
    fs.writeFileSync(path.join(__dirname, '../../uploads', nome), buf);
    await q('INSERT INTO ocorrencia_anexos (ocorrencia_id,url,tipo_mime,tamanho_bytes) VALUES ($1,$2,$3,$4)', [o.id, '/uploads/' + nome, m[1], buf.length]);
  }
  res.status(201).json(o);
}));

// GET /api/ocorrencias?situacao=&limite=   (servidor)
r.get('/', exigir('servidor'), wrap(async (req, res) => {
  const rows = await q(`SELECT o.id,o.protocolo,c.codigo AS categoria_codigo,c.nome AS categoria,l.nome AS local,o.descricao,o.gravidade,o.situacao,o.criado_em
      FROM ocorrencias o JOIN categorias_ocorrencia c ON c.id=o.categoria_id JOIN locais l ON l.id=o.local_id
     WHERE ($1::text IS NULL OR o.situacao=$1::text) ORDER BY o.criado_em DESC LIMIT $2::int`, [req.query.situacao || null, Math.min(parseInt(req.query.limite, 10) || 20, 100)]);
  res.json(rows.rows);
}));

// GET /api/ocorrencias/protocolo/:protocolo   (público: acompanhar relato)
r.get('/protocolo/:protocolo', wrap(async (req, res) => {
  const o = (await q(`SELECT o.id,o.protocolo,c.nome AS categoria,l.nome AS local,o.situacao,o.criado_em,o.resolvida_em
      FROM ocorrencias o JOIN categorias_ocorrencia c ON c.id=o.categoria_id JOIN locais l ON l.id=o.local_id WHERE o.protocolo=$1`, [req.params.protocolo])).rows[0];
  if (!o) return res.status(404).json({ erro: 'Protocolo não encontrado' });
  const h = await q('SELECT situacao_anterior,situacao_nova,comentario,criado_em FROM ocorrencia_historico WHERE ocorrencia_id=$1 ORDER BY criado_em,id', [o.id]);
  res.json({ ...o, historico: h.rows });
}));

// PATCH /api/ocorrencias/:id/situacao { situacao, comentario? }   (servidor)
r.patch('/:id/situacao', exigir('servidor'), wrap(async (req, res) => {
  const { situacao, comentario } = req.body;
  if (!SIT.includes(situacao)) return res.status(400).json({ erro: 'Situação inválida' });
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query("SELECT set_config('vigia.usuario_id',$1,true)", [String(req.user.id)]);
    const u = await c.query('UPDATE ocorrencias SET situacao=$1 WHERE id=$2 RETURNING id,protocolo,situacao,resolvida_em', [situacao, req.params.id]);
    if (!u.rows.length) { await c.query('ROLLBACK'); return res.status(404).json({ erro: 'Ocorrência não encontrada' }); }
    if (comentario) await c.query('UPDATE ocorrencia_historico SET comentario=$1 WHERE id=(SELECT MAX(id) FROM ocorrencia_historico WHERE ocorrencia_id=$2)', [comentario, req.params.id]);
    await c.query('COMMIT');
    res.json(u.rows[0]);
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}));
module.exports = r;
