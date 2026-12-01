const r = require('express').Router();
const { q } = require('../db');
const { wrap } = require('../utils');
const { opcional } = require('../middleware/auth');
const CONSELHO = { sozinho: 'Prefira ruas movimentadas e avise alguém sobre o trajeto.', casal: 'Prefira trechos iluminados e movimentados.', familia: 'Priorize horários com fluxo equilibrado e áreas bem iluminadas.', grupo: 'Combinem um ponto de encontro e fiquem juntos.', turista: 'Guarde seus pertences e mantenha o celular em segurança.' };
const RESUMO = { estavel: 'Bom horário para ir. Condições estáveis previstas.', atencao: 'Vá com atenção: o fluxo e a iluminação podem mudar nesse horário.', prioridade: 'Se puder, evite esse horário. A previsão indica prioridade de atenção.' };

// POST /api/recomendacao { local_id, data: 'AAAA-MM-DD', horario: 'HH:MM', perfil: codigo }
r.post('/', opcional, wrap(async (req, res) => {
  const { local_id, data, horario = '21:00', perfil = 'sozinho' } = req.body;
  if (!local_id || !/^\d{4}-\d{2}-\d{2}$/.test(data || '') || !/^\d{2}:\d{2}$/.test(horario)) return res.status(400).json({ erro: 'Informe o local, a data e o horário' });
  const l = (await q('SELECT local_id AS id,nome,nota FROM vw_mapa_preventivo WHERE local_id=$1', [local_id])).rows[0];
  if (!l) return res.status(404).json({ erro: 'Local não encontrado' });
  const dow = new Date(data + 'T12:00:00Z').getUTCDay(), h = parseInt(horario, 10);
  const pul = (await q('SELECT hora,nota FROM pulso_horario WHERE local_id=$1 AND dia_semana=$2 ORDER BY hora', [l.id, dow])).rows;
  const pt = pul.length ? pul.reduce((b, p) => (Math.abs(p.hora - h) < Math.abs(b.hora - h) ? p : b)) : null;
  const nota = pt ? pt.nota : l.nota;
  if (nota == null) return res.status(404).json({ erro: 'Ainda não há dados para este local' });
  const st = (await q('SELECT fn_status_da_nota($1) AS c', [nota])).rows[0].c;
  const i = pul.reduce((b, p, k) => (p.nota > pul[b].nota ? k : b), 0);
  const melhor = pul.length ? { inicio: pul[Math.max(0, i - 1)].hora, fim: pul[Math.min(pul.length - 1, i + 1)].hora } : null;
  const pf = (await q('SELECT id FROM perfis_passeio WHERE codigo=$1', [perfil])).rows[0];
  const texto = `${RESUMO[st]} ${CONSELHO[perfil] || ''}`.trim();
  await q(`INSERT INTO consultas_recomendacao (usuario_id,local_id,intencao,horario_previsto,perfil_passeio_id,nota_no_horario,status_codigo,recomendacao)
           VALUES ($1,$2,'evitar',$3,$4,$5,$6,$7)`, [req.user?.id || null, l.id, `${data}T${horario}:00-03:00`, pf?.id || null, nota, st, texto]);
  res.json({ local: l.nome, horario, nota, status_codigo: st, resumo: RESUMO[st], conselho: CONSELHO[perfil] || '', melhor_janela: melhor });
}));
module.exports = r;
