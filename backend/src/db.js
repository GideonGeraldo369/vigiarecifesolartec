require('./config');
const { Pool, types } = require('pg');
types.setTypeParser(20, (v) => parseInt(v, 10));   // bigint/COUNT -> número
types.setTypeParser(1700, (v) => parseFloat(v));   // numeric -> número
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
module.exports = { pool, q: (text, params) => pool.query(text, params) };
