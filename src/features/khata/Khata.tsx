import { useState, useEffect, useCallback } from 'react';
import { customerLedgerApi, customerPaymentsApi, customersApi } from '@/lib/api';
import type { Customer, CustomerLedger, CustomerPayment } from '@/types';
import { formatCurrency, formatDate, cn } from '@/lib/utils';

interface KhataRow {
  customer: Customer;
  totalCredit: number;
  paid: number;
  remaining: number;
  lastTransaction: string | null;
  status: 'overdue' | 'pending' | 'cleared';
}

interface KhataStats {
  totalReceivable: number;
  customersWithCredit: number;
  overdue: number;
  collectedThisMonth: number;
}

export default function Khata() {
  const [rows, setRows] = useState<KhataRow[]>([]);
  const [stats, setStats] = useState<KhataStats>({ totalReceivable: 0, customersWithCredit: 0, overdue: 0, collectedThisMonth: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [showDetail, setShowDetail] = useState(false);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<CustomerLedger[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [openingBalance, setOpeningBalance] = useState(0);

  const [showPayment, setShowPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<CustomerPayment['method']>('cash');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentSaving, setPaymentSaving] = useState(false);

  const loadKhata = useCallback(async () => {
    setLoading(true);
    try {
      const custRes = await customersApi.getAll({ limit: 200, search: search || undefined });
      if (!custRes.success) return;

      const customers = custRes.data.data;
      const creditCustomers = customers.filter((c) => c.balance > 0);

      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      let collectedThisMonth = 0;

      const khataRows: KhataRow[] = [];

      for (const c of customers) {
        if (c.balance <= 0 && c.balance === 0) {
          khataRows.push({
            customer: c,
            totalCredit: 0,
            paid: 0,
            remaining: 0,
            lastTransaction: c.updatedAt,
            status: 'cleared',
          });
          continue;
        }

        let totalCredit = 0;
        let paid = 0;
        let lastTxn: string | null = null;

        try {
          const ledgerRes = await customerLedgerApi.getEntries({ customerId: c.id, limit: 100 });
          if (ledgerRes.success) {
            const entries = ledgerRes.data.data;
            for (const e of entries) {
              totalCredit += e.debit;
              paid += e.credit;
              if (!lastTxn || new Date(e.createdAt) > new Date(lastTxn)) {
                lastTxn = e.createdAt;
              }
            }
          }
        } catch {
          // skip
        }

        const remaining = c.balance;
        let status: KhataRow['status'] = 'cleared';
        if (remaining > 0) {
          status = lastTxn && new Date(lastTxn) < new Date(now.getTime() - 30 * 86400000) ? 'overdue' : 'pending';
        }

        khataRows.push({
          customer: c,
          totalCredit,
          paid,
          remaining,
          lastTransaction: lastTxn || c.updatedAt,
          status,
        });

        try {
          const payRes = await customerPaymentsApi.getAll({ customerId: c.id, limit: 100 });
          if (payRes.success) {
            for (const p of payRes.data.data) {
              if (new Date(p.createdAt) >= new Date(monthStart)) {
                collectedThisMonth += p.amount;
              }
            }
          }
        } catch {
          // skip
        }
      }

      const totalReceivable = khataRows.reduce((s, r) => s + r.remaining, 0);
      const overdueAmount = khataRows.filter((r) => r.status === 'overdue').reduce((s, r) => s + r.remaining, 0);

      setRows(khataRows);
      setStats({
        totalReceivable,
        customersWithCredit: creditCustomers.length,
        overdue: overdueAmount,
        collectedThisMonth,
      });
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadKhata();
  }, [loadKhata]);

  const openDetail = async (customer: Customer) => {
    setDetailCustomer(customer);
    setShowDetail(true);
    setDetailLoading(true);
    try {
      const [ledgerRes, balanceRes] = await Promise.all([
        customerLedgerApi.getEntries({ customerId: customer.id, limit: 100 }),
        customerLedgerApi.getBalance({ customerId: customer.id }),
      ]);
      if (ledgerRes.success) setLedgerEntries(ledgerRes.data.data);
      if (balanceRes.success) setOpeningBalance(balanceRes.data.balance);
    } catch {
      // silent
    } finally {
      setDetailLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!detailCustomer || !paymentAmount || Number(paymentAmount) <= 0) return;
    setPaymentSaving(true);
    try {
      await customerPaymentsApi.create({
        customerId: detailCustomer.id,
        amount: Number(paymentAmount),
        method: paymentMethod,
        reference: paymentRef.trim() || undefined,
      });
      setShowPayment(false);
      setPaymentAmount('');
      setPaymentRef('');
      openDetail(detailCustomer);
      loadKhata();
    } catch {
      // silent
    } finally {
      setPaymentSaving(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-fg">Khata / Credit Management</h1>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-2 rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z" />
            </svg>
            Print
          </button>
          <button
            onClick={() => { setShowPayment(true); }}
            className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover-accent transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New Entry
          </button>
        </div>
      </div>

      {/* Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="rounded-theme-lg border border-theme bg-surface p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Receivable</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-red tabular-nums">{formatCurrency(stats.totalReceivable)}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Customers With Credit</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-fg tabular-nums">{stats.customersWithCredit.toLocaleString()}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Overdue</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-red tabular-nums">{formatCurrency(stats.overdue)}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Collected This Month</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-accent tabular-nums">{formatCurrency(stats.collectedThisMonth)}</div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg placeholder-muted outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </div>

      {/* Table */}
      <div className="rounded-theme-lg border border-theme bg-surface shadow-theme overflow-hidden">
        <div className="border-b border-theme px-4 py-3">
          <h2 className="text-base font-semibold text-fg">Khata Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-surface-alt border-b border-theme">
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Customer</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Phone</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Total Credit</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Paid</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Remaining</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Last Transaction</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted">
                    <div className="flex items-center justify-center gap-2">
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                      Loading...
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted">
                    <div className="text-4xl mb-2">💳</div>
                    <div className="font-semibold text-fg mb-1">No khata entries found</div>
                    <div className="text-sm">Credit transactions will appear here</div>
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.customer.id} className="border-b border-theme last:border-b-0 hover:bg-surface-alt transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-fg">{r.customer.name}</td>
                    <td className="px-4 py-3 text-sm text-fg">{r.customer.phone}</td>
                    <td className="px-4 py-3 text-sm font-mono text-fg">{formatCurrency(r.totalCredit)}</td>
                    <td className="px-4 py-3 text-sm font-mono text-fg">{formatCurrency(r.paid)}</td>
                    <td className={cn('px-4 py-3 text-sm font-mono font-bold', r.remaining > 0 ? 'text-red' : 'text-fg')}>
                      {formatCurrency(r.remaining)}
                    </td>
                    <td className="px-4 py-3 text-sm text-fg">{r.lastTransaction ? formatDate(r.lastTransaction) : '—'}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
                        r.status === 'overdue' && 'bg-red-light text-red',
                        r.status === 'pending' && 'bg-orange-light text-orange',
                        r.status === 'cleared' && 'bg-accent-light text-accent',
                      )}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {r.status === 'overdue' ? 'Overdue' : r.status === 'pending' ? 'Pending' : 'Cleared'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => openDetail(r.customer)}
                        className="inline-flex items-center gap-1.5 rounded-theme bg-accent px-3 py-1.5 text-xs font-medium text-white hover-accent transition-colors"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Khata Detail Modal */}
      {showDetail && detailCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => { setShowDetail(false); setDetailCustomer(null); }}>
          <div className="bg-surface rounded-theme-lg shadow-theme-lg w-full max-w-[520px] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-theme px-6 py-4">
              <h2 className="text-lg font-semibold text-fg">{detailCustomer.name} — Khata</h2>
              <button onClick={() => { setShowDetail(false); setDetailCustomer(null); }} className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-alt text-fg hover:bg-accent-light transition-colors">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-6 py-4">
              {/* Balance Cards */}
              <div className="flex gap-3 mb-5">
                <div className="flex-1 text-center p-3 bg-surface-alt rounded-theme">
                  <div className="text-[11px] text-muted">Opening Balance</div>
                  <div className="text-lg font-bold font-mono text-fg">{formatCurrency(openingBalance)}</div>
                </div>
                <div className="flex-1 text-center p-3 bg-red-light rounded-theme">
                  <div className="text-[11px] text-red">Current Balance</div>
                  <div className="text-lg font-bold font-mono text-red">{formatCurrency(detailCustomer.balance)}</div>
                </div>
              </div>

              {/* Transaction History */}
              <div className="text-sm font-semibold text-fg mb-2">Transaction History</div>
              {detailLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                </div>
              ) : ledgerEntries.length === 0 ? (
                <div className="text-center py-8 text-muted text-sm">No transactions found</div>
              ) : (
                <div>
                  {/* Header row */}
                  <div className="grid grid-cols-[100px_1fr_100px_120px] gap-3 py-2.5 border-b border-theme text-[11px] font-semibold uppercase tracking-wide text-muted">
                    <div>Date</div>
                    <div>Type</div>
                    <div></div>
                    <div className="text-right">Amount</div>
                  </div>
                  {ledgerEntries.map((entry) => (
                    <div key={entry.id} className="grid grid-cols-[100px_1fr_100px_120px] gap-3 py-2.5 border-b border-theme last:border-b-0 text-sm items-center">
                      <div className="text-fg">{formatDate(entry.createdAt)}</div>
                      <div>
                        <span className={cn(
                          'inline-block px-2 py-0.5 rounded text-[11px] font-semibold',
                          entry.type === 'sale' && 'bg-blue-light text-blue',
                          entry.type === 'payment' && 'bg-accent-light text-accent',
                          entry.type === 'adjustment' && 'bg-orange-light text-orange',
                          entry.type === 'opening' && 'bg-surface-alt text-muted',
                        )}>
                          {entry.type === 'sale' ? 'Sale' : entry.type === 'payment' ? 'Payment' : entry.type === 'adjustment' ? 'Adjustment' : 'Opening'}
                        </span>
                      </div>
                      <div className="text-muted text-xs font-mono">{entry.description || '—'}</div>
                      <div className={cn(
                        'text-right font-mono font-semibold',
                        entry.debit > 0 ? 'text-red' : 'text-accent',
                      )}>
                        {entry.debit > 0 ? `- ${formatCurrency(entry.debit)}` : `+ ${formatCurrency(entry.credit)}`}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 mt-4 justify-end">
                <button className="inline-flex items-center gap-1.5 rounded-theme border border-theme bg-surface px-3 py-2 text-xs font-medium text-fg hover:bg-surface-alt transition-colors">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z" />
                  </svg>
                  Print Khata
                </button>
                <button className="inline-flex items-center gap-1.5 rounded-theme border border-theme bg-surface px-3 py-2 text-xs font-medium text-fg hover:bg-surface-alt transition-colors">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  Share Statement
                </button>
                <button
                  onClick={() => setShowPayment(true)}
                  className="inline-flex items-center gap-1.5 rounded-theme bg-accent px-3 py-2 text-xs font-medium text-white hover-accent transition-colors"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  Add Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {showPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowPayment(false)}>
          <div className="bg-surface rounded-theme-lg shadow-theme-lg w-full max-w-[420px]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-theme px-6 py-4">
              <h2 className="text-lg font-semibold text-fg">Record Payment</h2>
              <button onClick={() => setShowPayment(false)} className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-alt text-fg hover:bg-accent-light transition-colors">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-6 py-4">
              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Customer</label>
                <select
                  value={detailCustomer?.id || ''}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    const c = rows.find((r) => r.customer.id === id)?.customer;
                    if (c) setDetailCustomer(c);
                  }}
                  className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                >
                  <option value="">Select customer</option>
                  {rows.filter((r) => r.remaining > 0).map((r) => (
                    <option key={r.customer.id} value={r.customer.id}>{r.customer.name} — {formatCurrency(r.remaining)}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Amount (PKR) *</label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as CustomerPayment['method'])}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="jazzcash">JazzCash</option>
                    <option value="easypaisa">EasyPaisa</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Reference</label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="Optional reference"
                  className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-theme px-6 py-4">
              <button
                onClick={() => setShowPayment(false)}
                className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handlePayment}
                disabled={paymentSaving || !paymentAmount || Number(paymentAmount) <= 0 || !detailCustomer}
                className="rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover-accent disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {paymentSaving ? 'Saving...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
