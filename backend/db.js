const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'calorie_tracker',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

async function initializeDatabase() {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'database', 'init.sql'), 'utf8');
  await pool.query(sql);
  console.log('PostgreSQL connected; schema and food catalog are ready.');
}

module.exports = { pool, initializeDatabase };
