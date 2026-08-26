import { useState, useEffect, useCallback } from 'react';
import { suppliersApi, supplierPaymentsApi } from '@/lib/api';
import type { Supplier } from '@/types';
import { formatCurrency, cn } from '@/lib/utils';

interface SupplierRow extends Supplier {
  totalPurchases: number;
  paid: number;
  outstanding: number;
  status: 'overdue' | 'pending' | 'settled';
}

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    companyName: '',
    phone: '',
    email: '',
    address: '',
    balance: 0,
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await suppliersApi.getAll({ page, limit: 20, search: search || undefined });
      if (res.success) {
        const rows: SupplierRow[] = res.data.data.map((s) => {
          const outstanding = Math.max(0, s.balance);
          const paid = Math.max(0, -s.balance);
          let status: SupplierRow['status'] = 'settled';
          if (outstanding > 0) {
            status = 'pending';
          }
          return {
            ...s,
            totalPurchases: paid + outstanding,
            paid,
            outstanding,
            status,
          };
        });
        setSuppliers(rows);
        setTotalPages(res.data.totalPages);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const handleCreate = async () => {
    if (!formData.name.trim() || !formData.phone.trim()) return;
    setSaving(true);
    try {
      await suppliersApi.create({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        address: formData.address.trim() || undefined,
        balance: Number(formData.balance) || 0,
      });
      setShowAddModal(false);
      setFormData({ name: '', companyName: '', phone: '', email: '', address: '', balance: 0, notes: '' });
      loadSuppliers();
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-fg">Suppliers</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover-accent transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Supplier
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search suppliers..."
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
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Supplier</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Company</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Phone</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Total Purchases</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Paid</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Outstanding</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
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
              ) : suppliers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted">
                    <div className="text-4xl mb-2">🚚</div>
                    <div className="font-semibold text-fg mb-1">No suppliers found</div>
                    <div className="text-sm">Add your first supplier to get started</div>
                  </td>
                </tr>
              ) : (
                suppliers.map((s) => (
                  <tr key={s.id} className="border-b border-theme last:border-b-0 hover:bg-surface-alt transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-fg">{s.name}</td>
                    <td className="px-4 py-3 text-sm text-fg">{s.email || '—'}</td>
                    <td className="px-4 py-3 text-sm text-fg">{s.phone}</td>
                    <td className="px-4 py-3 text-sm font-mono text-fg">{formatCurrency(s.totalPurchases)}</td>
                    <td className="px-4 py-3 text-sm font-mono text-fg">{formatCurrency(s.paid)}</td>
                    <td className={cn('px-4 py-3 text-sm font-mono font-semibold', s.outstanding > 0 ? 'text-red' : 'text-fg')}>
                      {formatCurrency(s.outstanding)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
                        s.status === 'overdue' && 'bg-red-light text-red',
                        s.status === 'pending' && 'bg-orange-light text-orange',
                        s.status === 'settled' && 'bg-accent-light text-accent',
                      )}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {s.status === 'overdue' ? 'Overdue' : s.status === 'pending' ? 'Dues Pending' : 'Settled'}
                      </span>
                    </td>
                  </tr>
                ))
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

      {/* Add Supplier Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAddModal(false)}>
          <div className="bg-surface rounded-theme-lg shadow-theme-lg w-full max-w-[480px] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-theme px-6 py-4">
              <h2 className="text-lg font-semibold text-fg">Add Supplier</h2>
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
                    placeholder="Contact person name"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Company Name</label>
                  <input
                    type="text"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    placeholder="Company name"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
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
              </div>
              <div className="mt-4">
                <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Optional"
                  className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>
              <div className="mt-4">
                <label className="block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5">Opening Balance (PKR)</label>
                <input
                  type="number"
                  value={formData.balance || ''}
                  onChange={(e) => setFormData({ ...formData, balance: Number(e.target.value) })}
                  placeholder="0"
                  className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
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
                {saving ? 'Saving...' : 'Save Supplier'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
