function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export default function TotalCard({ summary, selectedMonth }) {
  const topCategory = summary.byCategory?.[0] || null;
  const periodLabel = selectedMonth ? `For ${selectedMonth}` : 'All time';

  return (
    <section className="stats-grid" aria-label="Expense summary metrics">
      <div className="stat-card stat-primary">
        <div className="stat-label">Total Spent</div>
        <div className="stat-value">{formatCurrency(summary.total)}</div>
        <div className="stat-meta">{periodLabel}</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Transactions</div>
        <div className="stat-value">{summary.count}</div>
        <div className="stat-meta">Recorded expenses</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Average Expense</div>
        <div className="stat-value">{formatCurrency(summary.average)}</div>
        <div className="stat-meta">Per transaction</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Top Category</div>
        <div className="stat-value">{topCategory ? topCategory.category : '—'}</div>
        <div className="stat-meta">
          {topCategory ? `${formatCurrency(topCategory.total)} spent` : 'No data yet'}
        </div>
      </div>
    </section>
  );
}
