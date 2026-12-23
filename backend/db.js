const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'expenses.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    amount REAL NOT NULL CHECK (amount > 0),
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
  CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);
`);

function getAllExpenses({ category, month, search } = {}) {
  const clauses = [];
  const params = [];

  if (category && category !== 'All') {
    clauses.push('category = ?');
    params.push(category);
  }

  if (month) {
    clauses.push("strftime('%Y-%m', date) = ?");
    params.push(month);
  }

  if (search && search.trim()) {
    clauses.push('(LOWER(title) LIKE ? OR LOWER(notes) LIKE ? OR LOWER(category) LIKE ?)');
    const pattern = `%${search.trim().toLowerCase()}%`;
    params.push(pattern, pattern, pattern);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  return db
    .prepare(`SELECT id, title, amount, category, date, notes, created_at FROM expenses ${where} ORDER BY date DESC, id DESC`)
    .all(...params);
}

function getExpenseById(id) {
  return db
    .prepare('SELECT id, title, amount, category, date, notes, created_at FROM expenses WHERE id = ?')
    .get(id);
}

function createExpense({ title, amount, category, date, notes = '' }) {
  const stmt = db.prepare(`
    INSERT INTO expenses (title, amount, category, date, notes)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = stmt.run(title, amount, category, date, notes);
  return getExpenseById(result.lastInsertRowid);
}

function updateExpense(id, { title, amount, category, date, notes = '' }) {
  const stmt = db.prepare(`
    UPDATE expenses
    SET title = ?, amount = ?, category = ?, date = ?, notes = ?
    WHERE id = ?
  `);
  const result = stmt.run(title, amount, category, date, notes, id);
  if (result.changes === 0) return null;
  return getExpenseById(id);
}

function deleteExpense(id) {
  const result = db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
  return result.changes > 0;
}

function getSummary({ month } = {}) {
  const hasMonth = Boolean(month);
  const where = hasMonth ? "WHERE strftime('%Y-%m', date) = ?" : '';
  const params = hasMonth ? [month] : [];

  const totals = db
    .prepare(`SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count, COALESCE(AVG(amount), 0) AS average FROM expenses ${where}`)
    .get(...params);

  const byCategory = db
    .prepare(`
      SELECT category, ROUND(SUM(amount), 2) AS total, COUNT(*) AS count
      FROM expenses
      ${where}
      GROUP BY category
      ORDER BY total DESC
    `)
    .all(...params);

  const byMonth = db
    .prepare(`
      SELECT strftime('%Y-%m', date) AS month, ROUND(SUM(amount), 2) AS total, COUNT(*) AS count
      FROM expenses
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month DESC
      LIMIT 12
    `)
    .all()
    .reverse();

  const byDate = db
    .prepare(`
      SELECT date, ROUND(SUM(amount), 2) AS total, COUNT(*) AS count
      FROM expenses
      ${where}
      GROUP BY date
      ORDER BY date DESC
      LIMIT 14
    `)
    .all(...params)
    .reverse();

  return {
    total: Number(Number(totals.total).toFixed(2)),
    count: totals.count,
    average: Number(Number(totals.average).toFixed(2)),
    byCategory,
    byMonth,
    byDate,
  };
}

function getCategorySummary(month) {
  const hasMonth = Boolean(month);
  const where = hasMonth ? "WHERE strftime('%Y-%m', date) = ?" : '';
  const params = hasMonth ? [month] : [];

  const categories = db
    .prepare(`
      SELECT category, ROUND(SUM(amount), 2) AS total, COUNT(*) AS count
      FROM expenses
      ${where}
      GROUP BY category
      ORDER BY total DESC
    `)
    .all(...params);

  const total = Math.round(
    categories.reduce((sum, item) => sum + Number(item.total || 0), 0) * 100
  ) / 100;

  return {
    month: month || null,
    total,
    categories,
  };
}

function getMonthlySummary(year) {
  const hasYear = Boolean(year);
  const where = hasYear ? "WHERE strftime('%Y', date) = ?" : '';
  const params = hasYear ? [year] : [];

  const months = db
    .prepare(`
      SELECT strftime('%Y-%m', date) AS month, ROUND(SUM(amount), 2) AS total, COUNT(*) AS count
      FROM expenses
      ${where}
      GROUP BY strftime('%Y-%m', date)
      ORDER BY month ASC
    `)
    .all(...params);

  const total = Math.round(
    months.reduce((sum, item) => sum + Number(item.total || 0), 0) * 100
  ) / 100;

  return {
    year: year || null,
    total,
    months,
  };
}

function closeDb() {
  db.close();
}

module.exports = {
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
};
