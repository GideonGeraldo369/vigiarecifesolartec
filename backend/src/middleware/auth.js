require('../config');
const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'dev-secret-troque-em-producao';
const ler = (req) => {
  try { return jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET); } catch { return null; }
};
exports.assinar = (payload, exp = '8h') => jwt.sign(payload, SECRET, { expiresIn: exp });
exports.opcional = (req, _res, next) => { req.user = ler(req); next(); };
exports.exigir = (perfil) => (req, res, next) => {
  const u = ler(req);
  if (!u) return res.status(401).json({ erro: 'Faça login para continuar' });
  if (perfil && u.perfil !== perfil) return res.status(403).json({ erro: 'Acesso restrito ao servidor público' });
  req.user = u; next();
};
