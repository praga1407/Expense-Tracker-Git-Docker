const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const {
  DB_PATH,
  getAllExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  getSummary,
  getCategorySummary,
  getMonthlySummary,
  closeDb,
} = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const STATIC_DIR = process.env.STATIC_DIR || path.join(__dirname, 'public');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;
const YEAR_REGEX = /^\d{4}$/;

app.use(cors());
app.use(express.json());

function validateExpensePayload(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object.' };
  }

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const amount = Number(body.amount);
  const category = typeof body.category === 'string' && body.category.trim()
    ? body.category.trim()
    : 'Other';
  const date = typeof body.date === 'string' ? body.date.trim() : '';
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

  if (!title) {
    return { error: 'Title is required.' };
  }
  if (title.length > 120) {
    return { error: 'Title must be 120 characters or fewer.' };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'Amount must be a positive number.' };
  }
  if (!DATE_REGEX.test(date)) {
    return { error: 'Date must be in YYYY-MM-DD format.' };
  }
  if (notes.length > 300) {
    return { error: 'Notes must be 300 characters or fewer.' };
  }

  return {
    data: {
      title,
      amount: Math.round(amount * 100) / 100,
      category,
      date,
      notes,
    },
  };
}

function parseId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
  });
});

app.get('/api/summary/category', (req, res) => {
  const month = typeof req.query.month === 'string' && req.query.month.trim()
    ? req.query.month.trim()
    : undefined;

  if (month && !MONTH_REGEX.test(month)) {
    return res.status(400).json({ error: 'Month must be in YYYY-MM format.' });
  }

  return res.json(getCategorySummary(month));
});

app.get('/api/summary/monthly', (req, res) => {
  const year = typeof req.query.year === 'string' && req.query.year.trim()
    ? req.query.year.trim()
    : undefined;

  if (year && !YEAR_REGEX.test(year)) {
    return res.status(400).json({ error: 'Year must be in YYYY format.' });
  }

  return res.json(getMonthlySummary(year));
});

app.get('/api/expenses/summary', (req, res) => {
  const month = typeof req.query.month === 'string' && req.query.month.trim()
    ? req.query.month.trim()
    : undefined;

  if (month && !MONTH_REGEX.test(month)) {
    return res.status(400).json({ error: 'Month must be in YYYY-MM format.' });
  }

  return res.json(getSummary({ month }));
});

app.get('/api/expenses', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
  const month = typeof req.query.month === 'string' && req.query.month.trim()
    ? req.query.month.trim()
    : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;

  if (month && !MONTH_REGEX.test(month)) {
    return res.status(400).json({ error: 'Month must be in YYYY-MM format.' });
  }

  const expenses = getAllExpenses({ category, month, search });
  const total = Math.round(
    expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0) * 100
  ) / 100;

  return res.json({ expenses, total });
});

app.get('/api/expenses/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Invalid expense ID.' });
  }

  const expense = getExpenseById(id);
  if (!expense) {
    return res.status(404).json({ error: 'Expense not found.' });
  }

  return res.json(expense);
});

app.post('/api/expenses', (req, res) => {
  const { data, error } = validateExpensePayload(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const created = createExpense(data);
  return res.status(201).json(created);
});

app.put('/api/expenses/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Invalid expense ID.' });
  }

  const { data, error } = validateExpensePayload(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const updated = updateExpense(id, data);
  if (!updated) {
    return res.status(404).json({ error: 'Expense not found.' });
  }

  return res.json(updated);
});

app.delete('/api/expenses/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Invalid expense ID.' });
  }

  const deleted = deleteExpense(id);
  if (!deleted) {
    return res.status(404).json({ error: 'Expense not found.' });
  }

  return res.status(204).send();
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

if (fs.existsSync(STATIC_DIR)) {
  app.use(express.static(STATIC_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(STATIC_DIR, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }
  console.error('Unhandled error:', err);
  return res.status(500).json({ error: 'Internal server error.' });
});

const server = app.listen(PORT, HOST, () => {
  console.log(`Expense Tracker server listening on http://${HOST}:${PORT}`);
  console.log(`SQLite database: ${DB_PATH}`);
  if (fs.existsSync(STATIC_DIR)) {
    console.log(`Serving frontend from: ${STATIC_DIR}`);
  }
});

function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    closeDb();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
