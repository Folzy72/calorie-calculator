const express = require('express');
const cors = require('cors');
const { pool, initializeDatabase } = require('./db');
const { spawn } = require('child_process');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT || 3001);
app.use(cors({ origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/] }));
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch (e) { res.status(503).json({ status: 'error', message: 'PostgreSQL недоступен: ' + e.message }); }
});

// Экспорт текущего расчёта в CSV с помощью Python.
app.post('/api/export', (req, res) => {
  const items = req.body && req.body.items;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Добавьте продукты перед экспортом.' });
  }

  const scriptPath = path.join(__dirname, '..', 'python', 'export_calculation.py');
  const command = process.platform === 'win32' ? 'py' : 'python3';
  const args = process.platform === 'win32' ? ['-3', scriptPath] : [scriptPath];
  const child = spawn(command, args, { windowsHide: true });
  const chunks = [];
  let errorOutput = '';
  let finished = false;

  child.stdout.on('data', (chunk) => chunks.push(chunk));
  child.stderr.on('data', (chunk) => { errorOutput += chunk.toString(); });
  child.on('error', (err) => {
    if (finished) return;
    finished = true;
    res.status(500).json({ error: 'Не удалось запустить Python: ' + err.message });
  });
  child.on('close', (code) => {
    if (finished) return;
    finished = true;
    if (code !== 0) {
      return res.status(400).json({ error: errorOutput.trim() || 'Не удалось создать CSV-файл.' });
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="calculation.csv"');
    res.send(Buffer.concat(chunks));
  });
  child.stdin.on('error', () => {});
  child.stdin.end(JSON.stringify({ items }));
});

// Каталог продуктов доступен сразу: профиль и регистрация не требуются.
app.get('/api/foods', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const result = await pool.query(
      'SELECT id,name,calories,protein,fat,carbs FROM foods WHERE name ILIKE $1 ORDER BY name LIMIT 100',
      [`%${q}%`]
    );
    res.json({ foods: result.rows });
  } catch (e) { res.status(500).json({ error: 'Не удалось загрузить продукты: ' + e.message }); }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
});

initializeDatabase()
  .then(() => app.listen(PORT, () => console.log(`Calorie Calculator API: http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('\nНе удалось подключиться к PostgreSQL. Проверь backend/.env, пароль, имя базы и запущенную службу PostgreSQL.\n' + err.message);
    process.exit(1);
  });
