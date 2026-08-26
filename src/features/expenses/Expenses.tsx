import { useState, useEffect, useCallback } from 'react'
import { expensesApi, expenseCategoriesApi } from '@/lib/api'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import type { Expense, ExpenseCategory } from '@/types'

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Card', 'Mobile Wallet', 'Cheque']

const categoryColorMap: Record<string, { bg: string; text: string }> = {
  rent: { bg: 'bg-blue-light', text: 'text-blue' },
  utilities: { bg: 'bg-orange-light', text: 'text-orange' },
  salaries: { bg: 'bg-accent-light', text: 'text-accent' },
  transport: { bg: 'bg-blue-light', text: 'text-blue' },
  maintenance: { bg: 'bg-red-light', text: 'text-red' },
}

function getCategoryColors(name: string): { bg: string; text: string } {
  const lower = name.toLowerCase()
  for (const [key, colors] of Object.entries(categoryColorMap)) {
    if (lower.includes(key)) return colors
  }
  return { bg: 'bg-surface-alt', text: 'text-fg' }
}

export default function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [form, setForm] = useState({
    categoryId: '',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'Cash',
  })

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await expensesApi.getAll({ limit: 200 })
      if (res.success) setExpenses(res.data.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expenses')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchCategories = useCallback(async () => {
    try {
      const res = await expenseCategoriesApi.getAll()
      if (res.success) setCategories(res.data)
    } catch {
      // categories are non-critical
    }
  }, [])

  useEffect(() => {
    fetchExpenses()
    fetchCategories()
  }, [fetchExpenses, fetchCategories])

  const now = new Date()
  const monthTotal = expenses
    .filter((e) => {
      const d = new Date(e.date)
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    .reduce((s, e) => s + e.amount, 0)

  const todayTotal = expenses
    .filter((e) => new Date(e.date).toDateString() === now.toDateString())
    .reduce((s, e) => s + e.amount, 0)

  const yearTotal = expenses
    .filter((e) => new Date(e.date).getFullYear() === now.getFullYear())
    .reduce((s, e) => s + e.amount, 0)

  const resetForm = () =>
    setForm({
      categoryId: '',
      amount: '',
      description: '',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'Cash',
    })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.categoryId || !form.amount) return
    try {
      setSubmitting(true)
      setError(null)
      await expensesApi.create({
        categoryId: Number(form.categoryId),
        amount: Number(form.amount),
        description: form.description,
        date: form.date,
        paymentMethod: form.paymentMethod,
      })
      setShowModal(false)
      resetForm()
      fetchExpenses()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add expense')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-fg">Expenses</h1>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover-accent transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add Expense
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-theme bg-red-light p-3 text-sm text-red">{error}</div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 mb-6">
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">This Month</div>
          <div className="mt-2 text-xl font-bold font-mono text-red">{formatCurrency(monthTotal)}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Today</div>
          <div className="mt-2 text-xl font-bold font-mono text-fg">{formatCurrency(todayTotal)}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">This Year</div>
          <div className="mt-2 text-xl font-bold font-mono text-fg">{formatCurrency(yearTotal)}</div>
        </div>
      </div>

      <div className="rounded-theme-lg border border-theme bg-surface shadow-theme overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
          </div>
        ) : expenses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted">
            <svg className="mb-3 h-12 w-12 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <p className="font-medium text-fg">No expenses found</p>
            <p className="text-sm">Add your first expense to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-theme bg-surface-alt">
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Date</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Category</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Description</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Amount</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Payment Method</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Added By</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => {
                  const catName = expense.category?.name || 'Other'
                  const colors = getCategoryColors(catName)
                  return (
                    <tr key={expense.id} className="border-b border-theme last:border-0 hover:bg-surface-alt transition-colors">
                      <td className="px-4 py-3 text-sm">{formatDate(expense.date)}</td>
                      <td className="px-4 py-3">
                        <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', colors.bg, colors.text)}>
                          {catName}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">{expense.description}</td>
                      <td className="px-4 py-3 text-sm font-mono font-semibold">{formatCurrency(expense.amount)}</td>
                      <td className="px-4 py-3 text-sm">{expense.paymentMethod || '—'}</td>
                      <td className="px-4 py-3 text-sm">{expense.user?.name || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => !submitting && setShowModal(false)}>
          <div className="w-full max-w-[480px] rounded-theme-lg bg-surface shadow-theme-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-theme px-6 py-4">
              <h2 className="text-lg font-semibold text-fg">Add Expense</h2>
              <button
                onClick={() => !submitting && setShowModal(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-alt text-muted hover:text-fg transition-colors"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="px-6 py-4">
                <div className="mb-4">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Category</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    required
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                  >
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="mb-4">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Amount (PKR)</label>
                  <input
                    type="number"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    required
                    min="0"
                    placeholder="0"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light font-mono"
                  />
                </div>
                <div className="mb-4">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Description</label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="e.g. Shop rent — Main Branch"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                  />
                </div>
                <div className="mb-4">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Date</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                  />
                </div>
                <div className="mb-4">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Payment Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-theme px-6 py-4">
                <button
                  type="button"
                  onClick={() => !submitting && setShowModal(false)}
                  disabled={submitting}
                  className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !form.categoryId || !form.amount}
                  className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover-accent transition-colors disabled:opacity-50"
                >
                  {submitting && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
