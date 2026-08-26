import { useState, useEffect, useCallback } from 'react';
import { inventoryApi } from '@/lib/api';
import type { Product, InventoryTransaction } from '@/types';

export default function Inventory() {
  const [stockData, setStockData] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [adjustModal, setAdjustModal] = useState(false);
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [adjustForm, setAdjustForm] = useState({
    type: 'in',
    quantity: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [stockRes, txnRes] = await Promise.all([
        inventoryApi.getStock(),
        inventoryApi.getTransactions({ limit: 50 }),
      ]);
      if (stockRes.success) setStockData(stockRes.data);
      if (txnRes.success) setTransactions(txnRes.data.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load inventory data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const products: Product[] = stockData?.data || [];
  const totalProducts = stockData?.total || products.length;
  const totalStockValue = products.reduce((sum: number, p: Product) => sum + p.costPrice * p.stock, 0);
  const lowStock = products.filter((p: Product) => p.stock > 0 && p.stock <= p.minStock).length;
  const outOfStock = products.filter((p: Product) => p.stock === 0).length;
  const totalUnits = products.reduce((sum: number, p: Product) => sum + p.stock, 0);

  const openAdjust = (product: Product) => {
    setAdjustProduct(product);
    setAdjustForm({ type: 'in', quantity: '', notes: '' });
    setAdjustModal(true);
  };

  const handleAdjust = async () => {
    if (!adjustProduct || !adjustForm.quantity) return;
    try {
      setSubmitting(true);
      setError('');
      const qty = parseInt(adjustForm.quantity, 10);
      if (isNaN(qty) || qty <= 0) {
        setError('Quantity must be a positive number');
        return;
      }
      await inventoryApi.adjust({
        productId: adjustProduct.id,
        quantity: qty,
        type: adjustForm.type,
        notes: adjustForm.notes || undefined,
      });
      setAdjustModal(false);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to adjust stock');
    } finally {
      setSubmitting(false);
    }
  };

  const getStockStatus = (product: Product): { label: string; cls: string } => {
    if (product.stock === 0) return { label: 'Out', cls: 'bg-red-light text-red' };
    if (product.stock <= product.minStock) return { label: 'Low', cls: 'bg-orange-light text-orange' };
    return { label: 'OK', cls: 'bg-accent-light text-accent' };
  };

  const formatCurrency = (n: number) =>
    n >= 1000000
      ? `PKR ${(n / 1000000).toFixed(1)}M`
      : n >= 1000
        ? `PKR ${(n / 1000).toFixed(0)}K`
        : `PKR ${n.toLocaleString()}`;

  const getTxnTypeBadge = (type: string) => {
    switch (type) {
      case 'in':
        return 'bg-accent-light text-accent';
      case 'out':
        return 'bg-red-light text-red';
      case 'adjustment':
        return 'bg-blue-light text-blue';
      case 'return':
        return 'bg-orange-light text-orange';
      default:
        return 'bg-surface-alt text-muted';
    }
  };

  return (
    <div className="p-6">
      {error && !adjustModal && (
        <div className="mb-4 rounded-lg bg-red-light p-3 text-sm text-red border border-red/20">{error}</div>
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-fg">Inventory</h1>
        <div className="flex gap-2">
          <button className="btn-secondary inline-flex items-center gap-1.5 rounded-theme border border-theme px-3 py-1.5 text-sm font-medium text-fg bg-surface hover:bg-surface-alt transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Import
          </button>
          <button className="btn-secondary inline-flex items-center gap-1.5 rounded-theme border border-theme px-3 py-1.5 text-sm font-medium text-fg bg-surface hover:bg-surface-alt transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-3 mb-6">
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total Products</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-fg tabular-nums">{loading ? '—' : totalProducts}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total Stock Value</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-accent tabular-nums">{loading ? '—' : formatCurrency(totalStockValue)}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Low Stock</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-orange tabular-nums">{loading ? '—' : lowStock}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Out of Stock</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-red tabular-nums">{loading ? '—' : outOfStock}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Stock Units</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-fg tabular-nums">{loading ? '—' : totalUnits.toLocaleString()}</div>
        </div>
      </div>

      <div className="flex gap-0.5 border-b border-theme mb-5">
        <button
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'overview'
              ? 'text-accent border-accent'
              : 'text-muted border-transparent hover:text-fg'
          }`}
          onClick={() => setActiveTab('overview')}
        >
          Stock Overview
        </button>
        <button
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'movement'
              ? 'text-accent border-accent'
              : 'text-muted border-transparent hover:text-fg'
          }`}
          onClick={() => setActiveTab('movement')}
        >
          Stock Movement
        </button>
      </div>

      {loading ? (
        <div className="rounded-theme-lg border border-theme bg-surface p-12 text-center text-muted shadow-theme">
          <div className="text-lg font-medium text-fg">Loading inventory...</div>
        </div>
      ) : activeTab === 'overview' ? (
        <div className="rounded-theme-lg border border-theme bg-surface shadow-theme overflow-hidden">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-surface-alt border-b border-theme">
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Product</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Current Stock</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Min Stock</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Purchase Price</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Stock Value</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Status</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted">No products found</td>
                </tr>
              ) : (
                products.map((product) => {
                  const status = getStockStatus(product);
                  return (
                    <tr key={product.id} className="border-b border-theme last:border-b-0 hover:bg-surface-alt transition-colors">
                      <td className="px-4 py-3 text-sm font-semibold text-fg">{product.name}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">{product.stock}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">{product.minStock}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">PKR {product.costPrice.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">PKR {(product.costPrice * product.stock).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.cls}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          className="rounded-theme border border-theme bg-surface px-2.5 py-1 text-xs font-medium text-fg hover:bg-surface-alt transition-colors"
                          onClick={() => openAdjust(product)}
                        >
                          Adjust
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-theme-lg border border-theme bg-surface shadow-theme overflow-hidden">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-surface-alt border-b border-theme">
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Date</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Product</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Type</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Quantity</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Notes</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">User</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted">No transactions found</td>
                </tr>
              ) : (
                transactions.map((txn: any) => (
                  <tr key={txn.id} className="border-b border-theme last:border-b-0 hover:bg-surface-alt transition-colors">
                    <td className="px-4 py-3 text-sm text-fg">{new Date(txn.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-fg">{txn.product?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${getTxnTypeBadge(txn.type)}`}>
                        {txn.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-fg">{txn.quantity}</td>
                    <td className="px-4 py-3 text-sm text-muted">{txn.notes || '—'}</td>
                    <td className="px-4 py-3 text-sm text-fg">{txn.user?.name || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {adjustModal && adjustProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="rounded-theme-lg bg-surface shadow-theme-lg w-[480px] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-theme">
              <h2 className="text-lg font-semibold text-fg">Adjust Stock — {adjustProduct.name}</h2>
              <button
                className="w-7 h-7 rounded-md bg-surface-alt flex items-center justify-center text-muted hover:text-fg transition-colors"
                onClick={() => setAdjustModal(false)}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="px-6 py-5">
              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Product</label>
                <input
                  type="text"
                  value={adjustProduct.name}
                  disabled
                  className="w-full rounded-theme border border-theme bg-surface-alt px-3 py-2 text-sm text-muted cursor-not-allowed"
                />
              </div>
              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Adjustment Type</label>
                <select
                  value={adjustForm.type}
                  onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}
                  className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                >
                  <option value="in">Stock In</option>
                  <option value="out">Stock Out</option>
                  <option value="adjustment">Adjustment</option>
                </select>
              </div>
              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
                  placeholder="Enter quantity"
                  className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                />
              </div>
              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Notes</label>
                <textarea
                  value={adjustForm.notes}
                  onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                  placeholder="Optional notes"
                  rows={3}
                  className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light resize-none"
                />
              </div>
              {error && (
                <div className="mb-4 rounded-lg bg-red-light p-3 text-sm text-red border border-red/20">{error}</div>
              )}
            </div>
            <div className="flex justify-end gap-2 px-6 py-4 border-t border-theme">
              <button
                className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
                onClick={() => setAdjustModal(false)}
              >
                Cancel
              </button>
              <button
                className="rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
                onClick={handleAdjust}
                disabled={submitting || !adjustForm.quantity}
              >
                {submitting ? 'Saving...' : 'Submit Adjustment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
