import { useState, useEffect, useCallback } from 'react';
import { customersApi, salesApi, customerLedgerApi } from '@/lib/api';
import type { Customer, Sale } from '@/types';
import { formatCurrency, formatDate, cn } from '@/lib/utils';

interface CustomerStats {
  total: number;
  active: number;
  creditCustomers: number;
  outstandingReceivables: number;
}

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stats, setStats] = useState<CustomerStats>({ total: 0, active: 0, creditCustomers: 0, outstandingReceivables: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerSales, setCustomerSales] = useState<Sale[]>([]);
  const [profileLoading, setProfileLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    balance: 0,
    creditLimit: 0,
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await customersApi.getAll({ page, limit: 20, search: search || undefined });
      if (res.success) {
        setCustomers(res.data.data);
        setTotalPages(res.data.totalPages);

        const all = res.data.data;
        const active = all.filter((c) => c.isActive).length;
        const credit = all.filter((c) => c.balance > 0).length;
        const outstanding = all.reduce((sum, c) => sum + Math.max(0, c.balance), 0);
        setStats({
          total: res.data.total,
          active,
          creditCustomers: credit,
          outstandingReceivables: outstanding,
        });
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleCreate = async () => {
    if (!formData.name.trim() || !formData.phone.trim()) return;
    setSaving(true);
    try {
      await customersApi.create({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        address: formData.address.trim() || undefined,
        balance: Number(formData.balance) || 0,
        creditLimit: Number(formData.creditLimit) || 0,
      });
      setShowAddModal(false);
      setFormData({ name: '', phone: '', email: '', address: '', balance: 0, creditLimit: 0, notes: '' });
      loadCustomers();
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  const openProfile = async (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowProfileModal(true);
    setProfileLoading(true);
    try {
      const res = await salesApi.getAll({ customerId: customer.id, limit: 50 });
      if (res.success) {
        setCustomerSales(res.data.data);
      }
    } catch {
      // silent
    } finally {
      setProfileLoading(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-fg">Customers</h1>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-2 rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            Import
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover-accent transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Customer
          </button>
        </div>
      </div>

      {/* Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="rounded-theme-lg border border-theme bg-surface p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Customers</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-fg tabular-nums">{stats.total.toLocaleString()}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Active Customers</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-fg tabular-nums">{stats.active.toLocaleString()}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Credit Customers</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-orange tabular-nums">{stats.creditCustomers.toLocaleString()}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Outstanding Receivables</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-red tabular-nums">{formatCurrency(stats.outstandingReceivables)}</div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search customers..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full max-w-md rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg placeholder-muted outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
      </div>

      {/* Table */}
      <div className="rounded-theme-lg border border-theme bg-surface shadow-theme overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-surface-alt border-b border-theme">
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Name</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Phone</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Total Purchases</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Paid</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Credit</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Outstanding</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted">
                    <div className="flex items-center justify-center gap-2">
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                      Loading...
                    </div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted">
                    <div className="text-4xl mb-2">👥</div>
                    <div className="font-semibold text-fg mb-1">No customers found</div>
                    <div className="text-sm">Add your first customer to get started</div>
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const outstanding = Math.max(0, c.balance);
                  const paid = Math.max(0, -c.balance);
                  const credit = c.balance > 0 ? c.balance : 0;
                  return (
                    <tr key={c.id} className="border-b border-theme last:border-b-0 hover:bg-surface-alt transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-fg">{c.name}</td>
                      <td className="px-4 py-3 text-sm text-fg">{c.phone}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">{formatCurrency(paid + credit)}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">{formatCurrency(paid)}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">{formatCurrency(credit)}</td>
                      <td className={cn('px-4 py-3 text-sm font-mono font-semibold', outstanding > 0 ? 'text-red' : 'text-fg')}>
                        {formatCurrency(outstanding)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => openProfile(c)}
                          className="inline-flex items-center gap-1.5 rounded-theme border border-theme bg-surface px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-alt transition-colors"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                          </svg>
                          Profile
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-theme px-4 py-3">
            <span className="text-xs text-muted">Page {page} of {totalPages}</span>
            <div className="flex gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-theme border border-theme bg-surface px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-alt disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-theme border border-theme bg-surface px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-alt disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAddModal(false)}>
          <div className="bg-surface rounded-theme-lg shadow-theme-lg w-full max-w-[480px] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-theme px-6 py-4">
              <h2 className="text-lg font-semibold text-fg">Add Customer</h2>
              <button onClick={() => setShowAddModal(false)} className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-alt text-fg hover:bg-accent-light transition-colors">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Customer name"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Phone *</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="03XX-XXXXXXX"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Optional"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Address</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Optional"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Opening Balance (PKR)</label>
                  <input
                    type="number"
                    value={formData.balance || ''}
                    onChange={(e) => setFormData({ ...formData, balance: Number(e.target.value) })}
                    placeholder="0"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Credit Limit (PKR)</label>
                  <input
                    type="number"
                    value={formData.creditLimit || ''}
                    onChange={(e) => setFormData({ ...formData, creditLimit: Number(e.target.value) })}
                    placeholder="0"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Notes</label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Optional notes..."
                  className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 resize-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-theme px-6 py-4">
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={saving || !formData.name.trim() || !formData.phone.trim()}
                className="rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover-accent disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? 'Saving...' : 'Save Customer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Profile Modal */}
      {showProfileModal && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => { setShowProfileModal(false); setSelectedCustomer(null); }}>
          <div className="bg-surface rounded-theme-lg shadow-theme-lg w-full max-w-[520px] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-theme px-6 py-4">
              <h2 className="text-lg font-semibold text-fg">{selectedCustomer.name} — Profile</h2>
              <button onClick={() => { setShowProfileModal(false); setSelectedCustomer(null); }} className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-alt text-fg hover:bg-accent-light transition-colors">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-6 py-4">
              {/* Customer Info */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="rounded-theme bg-surface-alt p-3 text-center">
                  <div className="text-[11px] text-muted">Phone</div>
                  <div className="text-sm font-semibold text-fg mt-0.5">{selectedCustomer.phone}</div>
                </div>
                <div className="rounded-theme bg-surface-alt p-3 text-center">
                  <div className="text-[11px] text-muted">Balance</div>
                  <div className={cn('text-sm font-bold font-mono mt-0.5', selectedCustomer.balance > 0 ? 'text-red' : 'text-accent')}>
                    {formatCurrency(selectedCustomer.balance)}
                  </div>
                </div>
                {selectedCustomer.email && (
                  <div className="rounded-theme bg-surface-alt p-3 text-center">
                    <div className="text-[11px] text-muted">Email</div>
                    <div className="text-sm font-medium text-fg mt-0.5">{selectedCustomer.email}</div>
                  </div>
                )}
                {selectedCustomer.address && (
                  <div className="rounded-theme bg-surface-alt p-3 text-center">
                    <div className="text-[11px] text-muted">Address</div>
                    <div className="text-sm font-medium text-fg mt-0.5">{selectedCustomer.address}</div>
                  </div>
                )}
                <div className="rounded-theme bg-surface-alt p-3 text-center">
                  <div className="text-[11px] text-muted">Credit Limit</div>
                  <div className="text-sm font-bold font-mono text-fg mt-0.5">{formatCurrency(selectedCustomer.creditLimit)}</div>
                </div>
                <div className="rounded-theme bg-surface-alt p-3 text-center">
                  <div className="text-[11px] text-muted">Status</div>
                  <div className={cn('text-sm font-semibold mt-0.5', selectedCustomer.isActive ? 'text-accent' : 'text-muted')}>
                    {selectedCustomer.isActive ? 'Active' : 'Inactive'}
                  </div>
                </div>
              </div>

              {/* Purchase History */}
              <div className="text-sm font-semibold text-fg mb-2">Purchase History</div>
              {profileLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                </div>
              ) : customerSales.length === 0 ? (
                <div className="text-center py-8 text-muted text-sm">No purchases found</div>
              ) : (
                <div className="border border-theme rounded-theme overflow-hidden">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-surface-alt border-b border-theme">
                        <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Invoice</th>
                        <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Date</th>
                        <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Amount</th>
                        <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Paid</th>
                        <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerSales.slice(0, 10).map((sale) => (
                        <tr key={sale.id} className="border-b border-theme last:border-b-0 hover:bg-surface-alt transition-colors">
                          <td className="px-3 py-2 text-sm font-mono text-fg">{sale.invoiceNumber}</td>
                          <td className="px-3 py-2 text-sm text-fg">{formatDate(sale.createdAt)}</td>
                          <td className="px-3 py-2 text-sm font-mono text-fg">{formatCurrency(sale.total)}</td>
                          <td className="px-3 py-2 text-sm font-mono text-fg">{formatCurrency(sale.paid)}</td>
                          <td className="px-3 py-2">
                            <span className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
                              sale.status === 'completed' && 'bg-accent-light text-accent',
                              sale.status === 'pending' && 'bg-orange-light text-orange',
                              sale.status === 'cancelled' && 'bg-red-light text-red',
                            )}>
                              <span className="h-1.5 w-1.5 rounded-full bg-current" />
                              {sale.status === 'completed' ? 'Paid' : sale.status === 'pending' ? 'Pending' : 'Cancelled'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-theme px-6 py-4">
              <button
                onClick={() => { setShowProfileModal(false); setSelectedCustomer(null); }}
                className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
