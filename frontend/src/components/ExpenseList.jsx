import { CATEGORIES } from './ExpenseForm.jsx';

const CATEGORY_COLORS = {
  Food: '#f59e0b',
  Travel: '#3b82f6',
  Bills: '#8b5cf6',
  Shopping: '#ec4899',
  Other: '#64748b',
};

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(dateString) {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) return dateString;
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ExpenseList({
  expenses,
  loading,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  onEdit,
  onDelete,
}) {
  return (
    <section className="card" aria-label="Expense history">
      <div className="card-header">
        <div>
          <h2 className="card-title">Transactions</h2>
          <p className="card-subtitle">
            {expenses.length} {expenses.length === 1 ? 'entry' : 'entries'} shown
          </p>
        </div>
      </div>

      <div className="list-toolbar">
        <input
          type="search"
          className="search-input"
          placeholder="Search title, category, or notes..."
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Search expenses"
        />
        <select
          className="category-select"
          value={categoryFilter}
          onChange={(event) => onCategoryFilterChange(event.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="empty-state">Loading expenses...</div>
      ) : expenses.length === 0 ? (
        <div className="empty-state">
          <strong>No expenses found</strong>
          Add your first expense using the form or adjust the active filters.
        </div>
      ) : (
        <div className="expense-list">
          {expenses.map((expense) => {
            const dotColor = CATEGORY_COLORS[expense.category] || CATEGORY_COLORS.Other;
            return (
              <article key={expense.id} className="expense-item">
                <div className="expense-main">
                  <div className="expense-title-row">
                    <span className="expense-title">{expense.title}</span>
                    <span className="category-badge">
                      <span
                        className="legend-dot"
                        style={{ backgroundColor: dotColor }}
                        aria-hidden="true"
                      />
                      {expense.category}
                    </span>
                  </div>
                  <div className="expense-meta">
                    <span>{formatDate(expense.date)}</span>
                    {expense.notes && <span>• {expense.notes}</span>}
                  </div>
                </div>

                <div className="expense-right">
                  <span className="expense-amount">{formatCurrency(expense.amount)}</span>
                  <div className="expense-actions">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => onEdit(expense)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-ghost"
                      onClick={() => onDelete(expense)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
