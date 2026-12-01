const r = require('express').Router();
const { q } = require('../db');
const { wrap } = require('../utils');
const MSG = { estavel: 'Um bom momento para visitar', atencao: 'Vale redobrar a atenção', prioridade: 'Evite ir agora, se puder' };
const hoje = () => new Date(Date.now() - 3 * 3600e3).getUTCDay(); // dia da semana em Recife (UTC-3)

// GET /api/locais?busca=&ordem=prioridade  -> marcadores do Mapa Preventivo
r.get('/', wrap(async (req, res) => {
  const ordem = req.query.ordem === 'prioridade' ? 'nota ASC NULLS LAST, nome' : 'nome';
  const rows = await q(`SELECT local_id AS id,nome,tipo,regiao,latitude,longitude,nota,status_codigo,status_nome
      FROM vw_mapa_preventivo WHERE ($1::text='' OR (nome||' '||regiao||' '||tipo) ILIKE '%'||$1::text||'%') ORDER BY ${ordem}`, [req.query.busca || '']);
  res.json(rows.rows);
}));

// GET /api/locais/proximo?lat=&lng=&limite=  -> local mais próximo (GPS)
r.get('/proximo', wrap(async (req, res) => {
  const { lat, lng, limite } = req.query;
  if (isNaN(lat) || isNaN(lng) || lat === undefined || lng === undefined) return res.status(400).json({ erro: 'Informe lat e lng' });
  const n = (await q('SELECT local_id AS id,nome,distancia_m FROM fn_local_mais_proximo($1::float8,$2::float8,$3::int)', [lat, lng, limite || null])).rows[0];
  if (!n) return res.status(404).json({ erro: 'Nenhum local monitorado por perto' });
  res.json(n);
}));

// GET /api/locais/:id -> detalhe com os fatores do índice atual
r.get('/:id', wrap(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ erro: 'Local não encontrado' });
  const l = (await q('SELECT local_id AS id,nome,tipo,regiao,latitude,longitude,nota,status_codigo,status_nome,referencia_em FROM vw_mapa_preventivo WHERE local_id=$1', [req.params.id])).rows[0];
  if (!l) return res.status(404).json({ erro: 'Local não encontrado' });
  const f = await q('SELECT fator_codigo,fator,nivel,rotulo,nota FROM vw_local_fatores_atuais WHERE local_id=$1 AND exibir_no_detalhe ORDER BY ordem', [l.id]);
  res.json({ ...l, mensagem: MSG[l.status_codigo] || 'Sem dados recentes', fatores: f.rows });
}));

// GET /api/locais/:id/pulso?dia=0..6 -> Pulso do Recife
r.get('/:id/pulso', wrap(async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ erro: 'Local não encontrado' });
  const dia = req.query.dia !== undefined ? parseInt(req.query.dia, 10) : hoje();
  const p = (await q('SELECT hora,nota,status_codigo,status_nome,atencao_recomendada FROM vw_pulso WHERE local_id=$1 AND dia_semana=$2 ORDER BY hora', [req.params.id, dia])).rows;
  if (!p.length) return res.status(404).json({ erro: 'Sem Pulso cadastrado para este local' });
  const jan = (await q('SELECT hora_inicio AS inicio,hora_fim AS fim FROM vw_pulso_janelas WHERE local_id=$1 AND dia_semana=$2 ORDER BY hora_inicio', [req.params.id, dia])).rows;
  const i = p.reduce((b, x, k) => (x.nota > p[b].nota ? k : b), 0);
  res.json({ dia_semana: dia, pontos: p, atencao: jan, melhor_janela: { inicio: p[Math.max(0, i - 1)].hora, fim: p[Math.min(p.length - 1, i + 1)].hora } });
}));
module.exports = r;
