import { useEffect, useState } from 'react';

const CATEGORY_COLORS = {
  Food: '#f59e0b',
  Travel: '#3b82f6',
  Bills: '#8b5cf6',
  Shopping: '#ec4899',
  Other: '#64748b',
};

const FALLBACK_COLORS = ['#4f46e5', '#0ea5e9', '#14b8a6', '#f97316', '#e11d48'];

function getColor(category, index) {
  return CATEGORY_COLORS[category] || FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatMonthLabel(value) {
  if (!value) return '';
  const [year, month] = value.split('-').map(Number);
  if (!year || !month) return value;
  return new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'short' });
}

export default function SummaryCharts({ selectedMonth, refreshKey }) {
  const currentYear = String(new Date().getFullYear());
  const derivedYear = selectedMonth ? selectedMonth.slice(0, 4) : currentYear;
  const [selectedYear, setSelectedYear] = useState(derivedYear);
  const [categoryData, setCategoryData] = useState({ total: 0, categories: [] });
  const [monthlyData, setMonthlyData] = useState({ year: derivedYear, total: 0, months: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (selectedMonth) {
      setSelectedYear(selectedMonth.slice(0, 4));
    }
  }, [selectedMonth]);

  useEffect(() => {
    let active = true;

    async function loadCharts() {
      setLoading(true);
      setError('');
      try {
        const categoryUrl = selectedMonth
          ? `/api/summary/category?month=${encodeURIComponent(selectedMonth)}`
          : '/api/summary/category';
        const monthlyUrl = `/api/summary/monthly?year=${encodeURIComponent(selectedYear)}`;

        const [catRes, monthRes] = await Promise.all([
          fetch(categoryUrl),
          fetch(monthlyUrl),
        ]);

        if (!catRes.ok || !monthRes.ok) {
          throw new Error('Unable to load chart summaries.');
        }

        const [catJson, monthJson] = await Promise.all([catRes.json(), monthRes.json()]);

        if (!active) return;
        setCategoryData({
          total: Number(catJson?.total) || 0,
          categories: Array.isArray(catJson?.categories) ? catJson.categories : [],
        });
        setMonthlyData({
          year: monthJson?.year || selectedYear,
          total: Number(monthJson?.total) || 0,
          months: Array.isArray(monthJson?.months) ? monthJson.months : [],
        });
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load chart summaries.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCharts();
    return () => {
      active = false;
    };
  }, [selectedMonth, selectedYear, refreshKey]);

  const categories = categoryData.categories;
  const categoryTotal = categoryData.total;
  const months = monthlyData.months;
  const maxMonthValue = months.reduce((max, item) => Math.max(max, Number(item.total) || 0), 0);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const yearOptions = Array.from({ length: 5 }, (_, idx) => String(Number(currentYear) - idx));
  if (!yearOptions.includes(selectedYear)) {
    yearOptions.unshift(selectedYear);
  }

  return (
    <section className="card" aria-label="Spending charts">
      <div className="card-header">
        <div>
          <h2 className="card-title">Spending Overview</h2>
          <p className="card-subtitle">
            Category breakdown ({selectedMonth || 'all months'}) and monthly trend ({selectedYear})
          </p>
        </div>
      </div>

      {error && (
        <div className="banner banner-error" role="alert" style={{ marginBottom: 14 }}>
          <span>{error}</span>
        </div>
      )}

      <div className="charts-grid">
        <div className="chart-panel">
          <h3 className="chart-panel-title">By Category</h3>
          {loading && categories.length === 0 ? (
            <div className="empty-state">Loading chart...</div>
          ) : categories.length === 0 ? (
            <div className="empty-state">No category data yet.</div>
          ) : (
            <div className="donut-wrapper">
              <svg
                className="donut-svg"
                viewBox="0 0 148 148"
                role="img"
                aria-label="Category breakdown donut chart"
              >
                <circle
                  cx="74"
                  cy="74"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="20"
                />
                {categories.map((item, index) => {
                  const fraction = categoryTotal > 0 ? item.total / categoryTotal : 0;
                  const dashLength = fraction * circumference;
                  const dashOffset = -cumulativeOffset;
                  cumulativeOffset += dashLength;
                  return (
                    <circle
                      key={item.category}
                      cx="74"
                      cy="74"
                      r={radius}
                      fill="none"
                      stroke={getColor(item.category, index)}
                      strokeWidth="20"
                      strokeDasharray={`${dashLength} ${circumference}`}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 74 74)"
                    >
                      <title>{`${item.category}: ${formatCurrency(item.total)} (${Math.round(fraction * 100)}%)`}</title>
                    </circle>
                  );
                })}
                <text
                  x="74"
                  y="70"
                  textAnchor="middle"
                  fontSize="11"
                  fill="#64748b"
                  fontWeight="600"
                >
                  TOTAL
                </text>
                <text
                  x="74"
                  y="88"
                  textAnchor="middle"
                  fontSize="13"
                  fill="#0f172a"
                  fontWeight="700"
                >
                  {formatCurrency(categoryTotal)}
                </text>
              </svg>

              <ul className="donut-legend">
                {categories.map((item, index) => (
                  <li key={item.category} className="legend-item">
                    <span className="legend-label">
                      <span
                        className="legend-dot"
                        style={{ backgroundColor: getColor(item.category, index) }}
                        aria-hidden="true"
                      />
                      <span>{item.category}</span>
                    </span>
                    <span className="legend-amount">{formatCurrency(item.total)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="chart-panel">
          <div className="card-header" style={{ marginBottom: 8 }}>
            <h3 className="chart-panel-title" style={{ margin: 0 }}>
              Monthly Breakdown
            </h3>
            <select
              className="category-select"
              style={{ padding: '4px 8px', fontSize: '0.8rem' }}
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
              aria-label="Select year for monthly breakdown"
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          {loading && months.length === 0 ? (
            <div className="empty-state">Loading chart...</div>
          ) : months.length === 0 ? (
            <div className="empty-state">No expenses recorded in {selectedYear}.</div>
          ) : (
            <div className="bar-chart" role="img" aria-label={`Monthly breakdown for ${selectedYear}`}>
              {months.map((item) => {
                const heightPct = maxMonthValue > 0 ? Math.max((item.total / maxMonthValue) * 100, 4) : 4;
                return (
                  <div
                    key={item.month}
                    className="bar-col"
                    title={`${item.month}: ${formatCurrency(item.total)} (${item.count} ${item.count === 1 ? 'item' : 'items'})`}
                  >
                    <div className="bar-track">
                      <div className="bar-fill" style={{ height: `${heightPct}%` }} />
                    </div>
                    <span className="bar-label">{formatMonthLabel(item.month)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
