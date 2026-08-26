import { useState, useEffect, useCallback } from 'react'
import { paymentsApi } from '@/lib/api'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import type { CustomerPayment, SupplierPayment } from '@/types'

type TabKey = 'all' | 'customer' | 'supplier' | 'expense' | 'refund'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'customer', label: 'Customer Payments' },
  { key: 'supplier', label: 'Supplier Payments' },
  { key: 'expense', label: 'Expense Payments' },
  { key: 'refund', label: 'Refunds' },
]

type UnifiedPayment = {
  id: number
  date: string
  reference: string
  person: string
  type: 'customer' | 'supplier' | 'expense' | 'refund'
  amount: number
  method: string
  status: string
}

function unifyPayment(raw: CustomerPayment | SupplierPayment): UnifiedPayment {
  if ('customerId' in raw && raw.customerId) {
    return {
      id: raw.id,
      date: raw.createdAt,
      reference: raw.reference || `PAY-${raw.id}`,
      person: (raw as CustomerPayment).customer?.name || 'Customer',
      type: 'customer',
      amount: raw.amount,
      method: raw.method,
      status: 'Received',
    }
  }
  if ('supplierId' in raw && raw.supplierId) {
    return {
      id: raw.id,
      date: raw.createdAt,
      reference: raw.reference || `PAY-${raw.id}`,
      person: (raw as SupplierPayment).supplier?.name || 'Supplier',
      type: 'supplier',
      amount: raw.amount,
      method: raw.method,
      status: 'Sent',
    }
  }
  return {
    id: raw.id,
    date: raw.createdAt,
    reference: raw.reference || `PAY-${raw.id}`,
    person: 'Unknown',
    type: 'expense',
    amount: raw.amount,
    method: raw.method,
    status: 'Paid',
  }
}

function matchesTab(payment: UnifiedPayment, tab: TabKey): boolean {
  if (tab === 'all') return true
  if (tab === 'customer') return payment.type === 'customer'
  if (tab === 'supplier') return payment.type === 'supplier'
  if (tab === 'expense') return payment.type === 'expense'
  if (tab === 'refund') return payment.type === 'refund'
  return true
}

const typeBadgeColors: Record<string, { bg: string; text: string }> = {
  customer: { bg: 'bg-accent-light', text: 'text-accent' },
  supplier: { bg: 'bg-blue-light', text: 'text-blue' },
  expense: { bg: 'bg-orange-light', text: 'text-orange' },
  refund: { bg: 'bg-red-light', text: 'text-red' },
}

const typeLabels: Record<string, string> = {
  customer: 'Customer Payment',
  supplier: 'Supplier Payment',
  expense: 'Expense',
  refund: 'Refund',
}

const statusBadgeColors: Record<string, { bg: string; text: string }> = {
  Received: { bg: 'bg-accent-light', text: 'text-accent' },
  Sent: { bg: 'bg-accent-light', text: 'text-accent' },
  Paid: { bg: 'bg-accent-light', text: 'text-accent' },
}

function formatMethod(method: string): string {
  const map: Record<string, string> = {
    cash: 'Cash',
    bank: 'Bank Transfer',
    jazzcash: 'JazzCash',
    easypaisa: 'Easypaisa',
    other: 'Other',
  }
  return map[method] || method
}

export default function Payments() {
  const [payments, setPayments] = useState<UnifiedPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabKey>('all')

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await paymentsApi.getAll({ limit: 200 })
      if (res.success) {
        const raw = res.data.data
        setPayments(raw.map(unifyPayment))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payments')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPayments()
  }, [fetchPayments])

  const filtered = payments.filter((p) => matchesTab(p, activeTab))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-fg">Payments</h1>
        <button className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover-accent transition-colors">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Record Payment
        </button>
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
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z" />
            </svg>
            <p className="font-medium text-fg">No payments found</p>
            <p className="text-sm">
              {activeTab === 'all' ? 'Record your first payment to get started.' : 'No payments match this filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-theme bg-surface-alt">
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Date</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Reference</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Person/Company</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Type</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Amount</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Method</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((payment) => {
                  const typeColors = typeBadgeColors[payment.type] || typeBadgeColors.expense
                  const statusColors = statusBadgeColors[payment.status] || { bg: 'bg-surface-alt', text: 'text-muted' }
                  return (
                    <tr key={payment.id} className="border-b border-theme last:border-0 hover:bg-surface-alt transition-colors">
                      <td className="px-4 py-3 text-sm">{formatDate(payment.date)}</td>
                      <td className="px-4 py-3 text-sm font-mono">{payment.reference}</td>
                      <td className="px-4 py-3 text-sm">{payment.person}</td>
                      <td className="px-4 py-3">
                        <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', typeColors.bg, typeColors.text)}>
                          {typeLabels[payment.type]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-mono font-semibold">{formatCurrency(payment.amount)}</td>
                      <td className="px-4 py-3 text-sm">{formatMethod(payment.method)}</td>
                      <td className="px-4 py-3">
                        <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', statusColors.bg, statusColors.text)}>
                          {payment.status}
                        </span>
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
