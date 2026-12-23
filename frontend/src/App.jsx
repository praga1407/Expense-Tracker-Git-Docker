import { useCallback, useEffect, useState } from 'react';
import TotalCard from './components/TotalCard.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import SummaryCharts from './components/SummaryCharts.jsx';

const EMPTY_SUMMARY = {
  total: 0,
  count: 0,
  average: 0,
  byCategory: [],
  byMonth: [],
  byDate: [],
};

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data;
}

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingExpense, setEditingExpense] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const expenseParams = new URLSearchParams();
      if (selectedMonth) expenseParams.set('month', selectedMonth);
      if (categoryFilter && categoryFilter !== 'All') expenseParams.set('category', categoryFilter);
      if (searchQuery.trim()) expenseParams.set('search', searchQuery.trim());

      const summaryParams = new URLSearchParams();
      if (selectedMonth) summaryParams.set('month', selectedMonth);

      const expenseQuery = expenseParams.toString();
      const summaryQuery = summaryParams.toString();

      const [expenseData, summaryData] = await Promise.all([
        apiRequest(`/api/expenses${expenseQuery ? `?${expenseQuery}` : ''}`),
        apiRequest(`/api/expenses/summary${summaryQuery ? `?${summaryQuery}` : ''}`),
      ]);

      const expenseItems = Array.isArray(expenseData)
        ? expenseData
        : Array.isArray(expenseData?.expenses)
          ? expenseData.expenses
          : [];
      setExpenses(expenseItems);
      setSummary(summaryData || EMPTY_SUMMARY);
    } catch (err) {
      setError(err.message || 'Unable to load expenses.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, categoryFilter, searchQuery]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function handleSubmitExpense(payload) {
    setSubmitting(true);
    setError('');
    try {
      if (editingExpense) {
        await apiRequest(`/api/expenses/${editingExpense.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setEditingExpense(null);
        setNotice('Expense updated.');
      } else {
        await apiRequest('/api/expenses', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice('Expense added.');
      }
      setRefreshKey((prev) => prev + 1);
      await fetchData();
      return true;
    } catch (err) {
      setError(err.message || 'Failed to save expense.');
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteExpense(expense) {
    const confirmed = window.confirm(`Delete "${expense.title}"?`);
    if (!confirmed) return;

    setError('');
    try {
      await apiRequest(`/api/expenses/${expense.id}`, { method: 'DELETE' });
      if (editingExpense && editingExpense.id === expense.id) {
        setEditingExpense(null);
      }
      setNotice('Expense deleted.');
      setRefreshKey((prev) => prev + 1);
      await fetchData();
    } catch (err) {
      setError(err.message || 'Failed to delete expense.');
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">₹</div>
          <div>
            <h1>Expense Tracker</h1>
            <p>Track daily spending with React, Express, SQLite &amp; Docker</p>
          </div>
        </div>

        <div className="header-controls">
          <label className="month-filter" htmlFor="month-filter-input">
            <span>Month</span>
            <input
              id="month-filter-input"
              type="month"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
            />
          </label>
          {selectedMonth && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSelectedMonth('')}
            >
              Clear
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="banner banner-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
            ×
          </button>
        </div>
      )}

      {notice && (
        <div className="banner banner-success" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss notice">
            ×
          </button>
        </div>
      )}

      <TotalCard summary={summary} selectedMonth={selectedMonth} />

      <main className="main-grid">
        <ExpenseForm
          onSubmit={handleSubmitExpense}
          editingExpense={editingExpense}
          onCancelEdit={() => setEditingExpense(null)}
          submitting={submitting}
        />

        <div className="right-column">
          <SummaryCharts selectedMonth={selectedMonth} refreshKey={refreshKey} />
          <ExpenseList
            expenses={expenses}
            loading={loading}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            onEdit={setEditingExpense}
            onDelete={handleDeleteExpense}
          />
        </div>
      </main>
    </div>
  );
}
