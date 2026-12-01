// Cria a estrutura, carrega dados demonstrativos e as contas de teste.
// Uso:  npm run db:setup   |   npm run db:reset (apaga tudo e recria)
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool } = require('../src/db');
const sql = (f) => fs.readFileSync(path.join(__dirname, '../../database', f), 'utf8');

(async () => {
  const c = await pool.connect();
  try {
    if (process.argv.includes('--reset')) { await c.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;'); console.log('Banco limpo.'); }
    if (!(await c.query("SELECT to_regclass('public.usuarios') AS t")).rows[0].t) { await c.query(sql('schema.sql')); console.log('Estrutura criada.'); }
    else console.log('Estrutura já existe (use "npm run db:reset" para recriar).');
    if (!(await c.query('SELECT COUNT(*)::int AS n FROM locais')).rows[0].n) { await c.query(sql('seed.sql')); console.log('Dados demonstrativos carregados.'); }
    const hash = await bcrypt.hash('123456', 10);
    await c.query(`INSERT INTO usuarios (nome,email,senha_hash,perfil) VALUES
      ('Ana Souza','ana@email.com',$1,'cidadao'),('Marina Costa','marina@sesec.pe.gov.br',$1,'servidor') ON CONFLICT DO NOTHING`, [hash]);
    await c.query(`INSERT INTO servidores (usuario_id,orgao_id,equipe_id,matricula,cargo)
      SELECT u.id,o.id,(SELECT id FROM equipes WHERE orgao_id=o.id ORDER BY id LIMIT 1),'0001','Analista'
        FROM usuarios u, orgaos o WHERE u.email='marina@sesec.pe.gov.br' AND o.sigla='SESEC' ON CONFLICT DO NOTHING`);
    console.log('Contas de teste (senha 123456): ana@email.com (cidadão) e marina@sesec.pe.gov.br (servidor).');
  } catch (e) { console.error('Falha:', e.message); process.exitCode = 1; }
  finally { c.release(); await pool.end(); }
})();
