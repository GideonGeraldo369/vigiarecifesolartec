const r = require('express').Router();
const bcrypt = require('bcryptjs');
const { q } = require('../db');
const { wrap } = require('../utils');
const { assinar, exigir } = require('../middleware/auth');

// POST /api/auth/registrar { nome, email, senha, telefone? }  -> cria conta de cidadão
r.post('/registrar', wrap(async (req, res) => {
  const { nome, email, senha, telefone } = req.body;
  const tel = String(telefone || '').replace(/[^\d+()\s-]/g, '').trim().slice(0, 20) || null;
  if (!nome || !email || !senha || senha.length < 6) return res.status(400).json({ erro: 'Informe nome, e-mail e senha (mínimo 6 caracteres)' });
  try {
    const u = await q(`INSERT INTO usuarios (nome,email,senha_hash,perfil,telefone) VALUES ($1,$2,$3,'cidadao',$4) RETURNING id,nome,email,perfil`,
      [nome.trim(), email.trim(), await bcrypt.hash(senha, 10), tel]);
    res.status(201).json(u.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'E-mail já cadastrado' });
    if (e.code === '23514') return res.status(400).json({ erro: 'E-mail inválido' });
    throw e;
  }
}));

// POST /api/auth/login { email, senha, perfil: 'cidadao' | 'servidor' }
r.post('/login', wrap(async (req, res) => {
  const { email, senha, perfil = 'cidadao' } = req.body;
  const u = (await q(`SELECT u.id,u.nome,u.senha_hash,u.perfil,s.cargo,o.sigla AS orgao
      FROM usuarios u LEFT JOIN servidores s ON s.usuario_id=u.id LEFT JOIN orgaos o ON o.id=s.orgao_id
     WHERE lower(u.email)=lower($1) AND u.perfil=$2 AND u.ativo`, [email || '', perfil])).rows[0];
  if (!u || !(await bcrypt.compare(senha || '', u.senha_hash))) return res.status(401).json({ erro: 'E-mail ou senha incorretos' });
  await q('UPDATE usuarios SET ultimo_login_em=now() WHERE id=$1', [u.id]);
  res.json({ token: assinar({ id: u.id, nome: u.nome, perfil: u.perfil }), usuario: { id: u.id, nome: u.nome, perfil: u.perfil, cargo: u.cargo, orgao: u.orgao } });
}));

// POST /api/auth/visitante -> token somente leitura
r.post('/visitante', (_req, res) => res.json({ token: assinar({ nome: 'Visitante', perfil: 'visitante' }, '2h'), usuario: { nome: 'Visitante', perfil: 'visitante' } }));

// GET /api/auth/me
r.get('/me', exigir(), (req, res) => res.json(req.user));
module.exports = r;
