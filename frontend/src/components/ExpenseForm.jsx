import { useEffect, useState } from 'react';

export const CATEGORIES = [
  'Food',
  'Travel',
  'Bills',
  'Shopping',
  'Other',
];

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

const EMPTY_FORM = {
  title: '',
  amount: '',
  category: 'Food',
  date: getToday(),
  notes: '',
};

export default function ExpenseForm({ onSubmit, editingExpense, onCancelEdit, submitting }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingExpense) {
      setForm({
        title: editingExpense.title,
        amount: String(editingExpense.amount),
        category: editingExpense.category,
        date: editingExpense.date,
        notes: editingExpense.notes || '',
      });
      setError('');
    } else {
      setForm({ ...EMPTY_FORM, date: getToday() });
      setError('');
    }
  }, [editingExpense]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const title = form.title.trim();
    const amount = Number(form.amount);

    if (!title) {
      setError('Please enter an expense title.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Please enter an amount greater than 0.');
      return;
    }
    if (!form.date) {
      setError('Please choose a date.');
      return;
    }

    const ok = await onSubmit({
      title,
      amount: Math.round(amount * 100) / 100,
      category: form.category,
      date: form.date,
      notes: form.notes.trim(),
    });

    if (ok && !editingExpense) {
      setForm({ ...EMPTY_FORM, date: getToday() });
    }
  }

  return (
    <section className="card" aria-label={editingExpense ? 'Edit expense' : 'Add expense'}>
      <div className="card-header">
        <div>
          <h2 className="card-title">{editingExpense ? 'Edit Expense' : 'Add Expense'}</h2>
          <p className="card-subtitle">
            {editingExpense
              ? 'Update the details below and save your changes.'
              : 'Log a new transaction to your SQLite ledger.'}
          </p>
        </div>
      </div>

      <form className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="expense-title">Title</label>
          <input
            id="expense-title"
            name="title"
            type="text"
            maxLength={120}
            placeholder="e.g., Grocery shopping"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="expense-amount">Amount (₹)</label>
            <input
              id="expense-amount"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={handleChange}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="expense-date">Date</label>
            <input
              id="expense-date"
              name="date"
              type="date"
              value={form.date}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="expense-category">Category</label>
          <select
            id="expense-category"
            name="category"
            value={form.category}
            onChange={handleChange}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="expense-notes">Notes (optional)</label>
          <textarea
            id="expense-notes"
            name="notes"
            maxLength={300}
            placeholder="Receipt info, payment method, etc."
            value={form.notes}
            onChange={handleChange}
          />
        </div>

        {error && <p className="field-error">{error}</p>}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Saving...'
              : editingExpense
                ? 'Save Changes'
                : 'Add Expense'}
          </button>
          {editingExpense && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancelEdit}
              disabled={submitting}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
