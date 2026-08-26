import { useState, useEffect, useCallback } from 'react'
import { invoicesApi } from '@/lib/api'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import type { Invoice } from '@/types'

type TabKey = 'all' | 'paid' | 'unpaid' | 'partial' | 'overdue' | 'cancelled'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'paid', label: 'Paid' },
  { key: 'unpaid', label: 'Unpaid' },
  { key: 'partial', label: 'Partially Paid' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'cancelled', label: 'Cancelled' },
]

function getStatusBadge(status: string, dueDate?: string | null) {
  const isOverdue =
    status !== 'paid' && dueDate && new Date(dueDate) < new Date()

  if (status === 'paid') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-accent-light px-2.5 py-0.5 text-xs font-medium text-accent">● Paid</span>
  }
  if (status === 'partial') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-orange-light px-2.5 py-0.5 text-xs font-medium text-orange">● Partial</span>
  }
  if (isOverdue) {
    return <span className="inline-flex items-center gap-1 rounded-full bg-red-light px-2.5 py-0.5 text-xs font-medium text-red">● Overdue</span>
  }
  if (status === 'unpaid') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-red-light px-2.5 py-0.5 text-xs font-medium text-red">● Unpaid</span>
  }
  if (status === 'cancelled') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-medium text-muted">● Cancelled</span>
  }
  return <span className="inline-flex items-center gap-1 rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-medium text-muted">● {status}</span>
}

function matchesTab(invoice: Invoice, tab: TabKey): boolean {
  const raw = invoice as unknown as { status?: string }
  const status = raw.status || invoice.status
  if (tab === 'all') return true
  if (tab === 'paid') return status === 'paid'
  if (tab === 'unpaid') return status === 'unpaid'
  if (tab === 'partial') return status === 'partial'
  if (tab === 'cancelled') return status === 'cancelled'
  if (tab === 'overdue') {
    return (
      status !== 'paid' &&
      status !== 'cancelled' &&
      !!invoice.dueDate &&
      new Date(invoice.dueDate) < new Date()
    )
  }
  return true
}

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabKey>('all')

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await invoicesApi.getAll({ limit: 200 })
      if (res.success) setInvoices(res.data.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load invoices')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchInvoices()
  }, [fetchInvoices])

  const filtered = invoices.filter((inv) => matchesTab(inv, activeTab))

  const handleExport = () => {
    const headers = ['Invoice', 'Customer', 'Date', 'Amount', 'Paid', 'Remaining', 'Status']
    const rows = filtered.map((inv) => [
      inv.invoiceNumber,
      inv.customer?.name || '',
      formatDate(inv.dueDate || inv.createdAt),
      inv.total,
      inv.total - inv.due,
      inv.due,
      inv.status,
    ])
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `invoices-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-fg">Invoices</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Export
          </button>
          <button className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover-accent transition-colors">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Invoice
          </button>
        </div>
      </div>

      <div className="mb-4 flex gap-0.5 border-b border-theme overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'whitespace-nowrap px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
              activeTab === tab.key
                ? 'border-accent text-accent'
                : 'border-transparent text-muted hover:text-fg'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="rounded-theme-lg border border-theme bg-surface shadow-theme overflow-hidden">
        {error && (
          <div className="m-4 rounded-theme bg-red-light p-3 text-sm text-red">{error}</div>
        )}
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted">
            <svg className="mb-3 h-12 w-12 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="font-medium text-fg">No invoices found</p>
            <p className="text-sm">
              {activeTab === 'all' ? 'Create your first invoice to get started.' : 'No invoices match this filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-theme bg-surface-alt">
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Invoice</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Customer</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Date</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Amount</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Paid</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Remaining</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const paid = inv.total - inv.due
                  return (
                    <tr key={inv.id} className="border-b border-theme last:border-0 hover:bg-surface-alt transition-colors">
                      <td className="px-4 py-3 text-sm font-mono">{inv.invoiceNumber}</td>
                      <td className="px-4 py-3 text-sm">{inv.customer?.name || 'Walk-in Customer'}</td>
                      <td className="px-4 py-3 text-sm">{formatDate(inv.dueDate || inv.createdAt)}</td>
                      <td className="px-4 py-3 text-sm font-mono font-semibold">{formatCurrency(inv.total)}</td>
                      <td className="px-4 py-3 text-sm font-mono">{formatCurrency(paid)}</td>
                      <td className={cn('px-4 py-3 text-sm font-mono', inv.due > 0 && 'text-red font-semibold')}>
                        {formatCurrency(inv.due)}
                      </td>
                      <td className="px-4 py-3">{getStatusBadge(inv.status, inv.dueDate)}</td>
                      <td className="px-4 py-3">
                        <button className="rounded-theme border border-theme bg-surface px-3 py-1 text-xs font-medium text-fg hover:bg-surface-alt transition-colors">
                          View
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
