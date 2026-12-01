const r = require('express').Router();
const { q } = require('../db');
const { wrap } = require('../utils');
const { exigir } = require('../middleware/auth');
r.use(exigir('servidor'));

// GET /api/painel/resumo -> contadores do topo da Visão geral
r.get('/resumo', wrap(async (_req, res) => {
  const x = (await q('SELECT p.*,(SELECT ROUND(AVG(nota))::int FROM vw_indice_atual) AS indice_geral FROM vw_painel_servidor p')).rows[0];
  res.json(x);
}));

// GET /api/painel/prioridades -> "onde agir primeiro"
r.get('/prioridades', wrap(async (req, res) => {
  const rows = await q(`SELECT local_id AS id,local_nome AS nome,regiao,nota,status_codigo,ocorrencias_pendentes,alertas_abertos,pontuacao_prioridade
      FROM vw_prioridade_atuacao ORDER BY pontuacao_prioridade DESC LIMIT $1::int`, [Math.min(parseInt(req.query.limite, 10) || 4, 20)]);
  res.json(rows.rows);
}));

// GET /api/painel/alertas -> alertas abertos
r.get('/alertas', wrap(async (_req, res) => {
  const rows = await q(`SELECT a.id,a.titulo,a.descricao,a.recomendacao,a.status_codigo,a.situacao,a.janela_inicio,a.janela_fim,l.nome AS local,r.nome AS regiao
      FROM alertas a LEFT JOIN locais l ON l.id=a.local_id LEFT JOIN regioes r ON r.id=COALESCE(a.regiao_id,l.regiao_id)
     WHERE a.situacao IN ('aberto','em_analise') ORDER BY CASE a.status_codigo WHEN 'prioridade' THEN 0 ELSE 1 END, a.criado_em DESC`);
  res.json(rows.rows);
}));

// GET /api/painel/acoes
r.get('/acoes', wrap(async (_req, res) => {
  const rows = await q(`SELECT a.id,a.titulo,a.prioridade,a.situacao,a.prevista_para,l.nome AS local,e.nome AS equipe
      FROM acoes_preventivas a JOIN locais l ON l.id=a.local_id LEFT JOIN equipes e ON e.id=a.equipe_id ORDER BY a.criado_em DESC LIMIT 50`);
  res.json(rows.rows);
}));

// POST /api/painel/acoes { local_id, titulo?, categoria?, prioridade?, alerta_id? } -> aciona equipe
r.post('/acoes', wrap(async (req, res) => {
  const { local_id, titulo, categoria = 'outro', prioridade = 2, alerta_id = null } = req.body;
  if (!local_id) return res.status(400).json({ erro: 'Informe o local' });
  const l = (await q('SELECT nome FROM locais WHERE id=$1', [local_id])).rows[0];
  const c = (await q('SELECT id FROM categorias_ocorrencia WHERE codigo=$1', [categoria])).rows[0];
  if (!l || !c) return res.status(400).json({ erro: 'Local ou categoria inválidos' });
  const eq = (await q('SELECT equipe_id FROM servidores WHERE usuario_id=$1', [req.user.id])).rows[0];
  const a = (await q(`INSERT INTO acoes_preventivas (alerta_id,local_id,categoria_id,equipe_id,responsavel_id,titulo,prioridade,nota_antes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,(SELECT nota FROM vw_indice_atual WHERE local_id=$2)) RETURNING *`,
    [alerta_id, local_id, c.id, eq?.equipe_id || null, req.user.id, titulo || `Ação preventiva em ${l.nome}`, prioridade])).rows[0];
  res.status(201).json(a);
}));

// PATCH /api/painel/acoes/:id { situacao, resultado? }
r.patch('/acoes/:id', wrap(async (req, res) => {
  const { situacao, resultado = null } = req.body;
  if (!['planejada', 'em_execucao', 'concluida', 'cancelada'].includes(situacao)) return res.status(400).json({ erro: 'Situação inválida' });
  const a = (await q(`UPDATE acoes_preventivas SET situacao=$1::text,resultado=COALESCE($2::text,resultado),
      iniciada_em=CASE WHEN $1::text='em_execucao' THEN COALESCE(iniciada_em,now()) ELSE iniciada_em END,
      concluida_em=CASE WHEN $1::text='concluida' THEN now() ELSE concluida_em END,
      nota_depois=CASE WHEN $1::text='concluida' THEN (SELECT nota FROM vw_indice_atual WHERE local_id=acoes_preventivas.local_id) ELSE nota_depois END
      WHERE id=$3 RETURNING *`, [situacao, resultado, req.params.id])).rows[0];
  if (!a) return res.status(404).json({ erro: 'Ação não encontrada' });
  res.json(a);
}));
module.exports = r;
