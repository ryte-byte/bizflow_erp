import { useState, useEffect, useCallback } from 'react';
import { purchasesApi, suppliersApi, productsApi } from '@/lib/api';
import type { Purchase, PurchaseItem, Supplier, Product } from '@/types';

interface PurchaseItemForm {
  productId: number;
  quantity: string;
  unitPrice: string;
}

interface PurchaseForm {
  supplierId: string;
  items: PurchaseItemForm[];
  discount: string;
  tax: string;
  paid: string;
  paymentMethod: string;
}

const emptyForm: PurchaseForm = {
  supplierId: '',
  items: [{ productId: 0, quantity: '', unitPrice: '' }],
  discount: '0',
  tax: '0',
  paid: '',
  paymentMethod: 'cash',
};

export default function Purchases() {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [form, setForm] = useState<PurchaseForm>({ ...emptyForm });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [viewModal, setViewModal] = useState(false);
  const [viewPurchase, setViewPurchase] = useState<any>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [purchRes, suppRes, prodRes] = await Promise.all([
        purchasesApi.getAll({ limit: 100 }),
        suppliersApi.getAll({ limit: 200 }),
        productsApi.getAll({ limit: 200 }),
      ]);
      if (purchRes.success) setPurchases(purchRes.data.data);
      if (suppRes.success) setSuppliers(suppRes.data.data);
      if (prodRes.success) setProducts(prodRes.data.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalPurchases = purchases.reduce((sum: number, p: any) => sum + p.total, 0);
  const pendingOrders = purchases.filter((p: any) => p.status === 'pending').length;
  const supplierPayables = purchases.reduce((sum: number, p: any) => sum + (p.due || 0), 0);
  const thisMonth = purchases
    .filter((p: any) => {
      const d = new Date(p.createdAt);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum: number, p: any) => sum + p.total, 0);

  const openCreate = () => {
    setForm({ ...emptyForm });
    setError('');
    setCreateModal(true);
  };

  const addItem = () => {
    setForm({ ...form, items: [...form.items, { productId: 0, quantity: '', unitPrice: '' }] });
  };

  const removeItem = (idx: number) => {
    if (form.items.length <= 1) return;
    setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });
  };

  const updateItem = (idx: number, field: keyof PurchaseItemForm, value: string) => {
    const items = [...form.items];
    items[idx] = { ...items[idx], [field]: value };
    setForm({ ...form, items });
  };

  const itemsTotal = form.items.reduce((sum, item) => {
    const qty = parseInt(item.quantity, 10) || 0;
    const price = parseFloat(item.unitPrice) || 0;
    return sum + qty * price;
  }, 0);

  const discount = parseFloat(form.discount) || 0;
  const tax = parseFloat(form.tax) || 0;
  const grandTotal = itemsTotal - discount + tax;

  const handleCreate = async () => {
    if (!form.supplierId) {
      setError('Please select a supplier');
      return;
    }
    const validItems = form.items.filter((i) => i.productId > 0 && parseInt(i.quantity, 10) > 0);
    if (validItems.length === 0) {
      setError('Please add at least one valid item');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const payload = {
        supplierId: parseInt(form.supplierId, 10),
        subtotal: itemsTotal,
        discount,
        tax,
        total: grandTotal,
        paid: parseFloat(form.paid) || 0,
        due: grandTotal - (parseFloat(form.paid) || 0),
        status: (parseFloat(form.paid) || 0) >= grandTotal ? 'received' : 'pending',
        items: validItems.map((i) => ({
          productId: i.productId,
          quantity: parseInt(i.quantity, 10),
          unitPrice: parseFloat(i.unitPrice),
          total: parseInt(i.quantity, 10) * parseFloat(i.unitPrice),
        })),
      };
      await purchasesApi.create(payload as any);
      setCreateModal(false);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to create purchase order');
    } finally {
      setSubmitting(false);
    }
  };

  const openView = (purchase: any) => {
    setViewPurchase(purchase);
    setViewModal(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'received':
        return 'bg-accent-light text-accent';
      case 'pending':
        return 'bg-orange-light text-orange';
      case 'cancelled':
        return 'bg-red-light text-red';
      default:
        return 'bg-surface-alt text-muted';
    }
  };

  const getPaymentBadge = (paid: number, total: number) => {
    if (paid >= total) return { label: 'Paid', cls: 'bg-accent-light text-accent' };
    if (paid > 0) return { label: 'Partial', cls: 'bg-orange-light text-orange' };
    return { label: 'Unpaid', cls: 'bg-red-light text-red' };
  };

  const getSupplierName = (supplierId: number) =>
    suppliers.find((s) => s.id === supplierId)?.name || '—';

  return (
    <div className="p-6">
      {error && !createModal && (
        <div className="mb-4 rounded-lg bg-red-light p-3 text-sm text-red border border-red/20">{error}</div>
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-fg">Purchases</h1>
        <button
          className="inline-flex items-center gap-1.5 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          onClick={openCreate}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Create Purchase Order
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Total Purchases</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-fg tabular-nums">{loading ? '—' : `PKR ${totalPurchases.toLocaleString()}`}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Pending Orders</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-orange tabular-nums">{loading ? '—' : pendingOrders}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Supplier Payables</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-red tabular-nums">{loading ? '—' : `PKR ${supplierPayables.toLocaleString()}`}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">This Month</div>
          <div className="mt-1.5 text-xl font-bold font-mono text-fg tabular-nums">{loading ? '—' : `PKR ${thisMonth.toLocaleString()}`}</div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-theme-lg border border-theme bg-surface p-12 text-center text-muted shadow-theme">
          <div className="text-lg font-medium text-fg">Loading purchases...</div>
        </div>
      ) : (
        <div className="rounded-theme-lg border border-theme bg-surface shadow-theme overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-theme">
            <h2 className="text-base font-semibold text-fg">Purchase Orders</h2>
          </div>
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-surface-alt border-b border-theme">
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">PO Number</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Supplier</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Date</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Items</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Amount</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Payment</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Status</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted">No purchase orders found</td>
                </tr>
              ) : (
                purchases.map((purchase: any) => {
                  const payment = getPaymentBadge(purchase.paid || 0, purchase.total);
                  return (
                    <tr key={purchase.id} className="border-b border-theme last:border-b-0 hover:bg-surface-alt transition-colors">
                      <td className="px-4 py-3 text-sm font-mono text-fg">{purchase.poNumber}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-fg">{getSupplierName(purchase.supplierId)}</td>
                      <td className="px-4 py-3 text-sm text-fg">{new Date(purchase.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">{purchase.items?.length || 0}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">PKR {purchase.total.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm font-mono text-fg">PKR {(purchase.paid || 0).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${payment.cls}`}>
                          {payment.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          className="rounded-theme border border-theme bg-surface px-2.5 py-1 text-xs font-medium text-fg hover:bg-surface-alt transition-colors"
                          onClick={() => openView(purchase)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {createModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="rounded-theme-lg bg-surface shadow-theme-lg w-[540px] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-theme">
              <h2 className="text-lg font-semibold text-fg">Create Purchase Order</h2>
              <button
                className="w-7 h-7 rounded-md bg-surface-alt flex items-center justify-center text-muted hover:text-fg transition-colors"
                onClick={() => setCreateModal(false)}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="px-6 py-5">
              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Supplier</label>
                <select
                  value={form.supplierId}
                  onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                  className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                >
                  <option value="">Select supplier...</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Items</label>
                {form.items.map((item, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <select
                      value={item.productId}
                      onChange={(e) => updateItem(idx, 'productId', e.target.value)}
                      className="flex-1 rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                    >
                      <option value={0}>Select product...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                      placeholder="Qty"
                      className="w-20 rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                    />
                    <input
                      type="number"
                      min="0"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(idx, 'unitPrice', e.target.value)}
                      placeholder="Cost"
                      className="w-24 rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                    />
                    <button
                      className="w-8 h-8 flex items-center justify-center rounded-theme border border-theme text-red hover:bg-red-light transition-colors shrink-0"
                      onClick={() => removeItem(idx)}
                      disabled={form.items.length <= 1}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                ))}
                <button
                  className="mt-1 text-xs font-medium text-accent hover:underline"
                  onClick={addItem}
                >
                  + Add item
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Discount</label>
                  <input
                    type="number"
                    min="0"
                    value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Tax</label>
                  <input
                    type="number"
                    min="0"
                    value={form.tax}
                    onChange={(e) => setForm({ ...form, tax: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                  />
                </div>
              </div>

              <div className="mb-4 rounded-theme border border-theme bg-surface-alt p-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted">Subtotal</span>
                  <span className="font-mono text-fg">PKR {itemsTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted">Discount</span>
                  <span className="font-mono text-red">- PKR {discount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted">Tax</span>
                  <span className="font-mono text-fg">PKR {tax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm font-bold border-t border-theme pt-1 mt-1">
                  <span className="text-fg">Total</span>
                  <span className="font-mono text-fg">PKR {grandTotal.toLocaleString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Amount Paid</label>
                  <input
                    type="number"
                    min="0"
                    value={form.paid}
                    onChange={(e) => setForm({ ...form, paid: e.target.value })}
                    placeholder="0"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">Payment Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent-light"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="jazzcash">JazzCash</option>
                    <option value="easypaisa">EasyPaisa</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="mb-4 rounded-lg bg-red-light p-3 text-sm text-red border border-red/20">{error}</div>
              )}
            </div>
            <div className="flex justify-end gap-2 px-6 py-4 border-t border-theme">
              <button
                className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
                onClick={() => setCreateModal(false)}
              >
                Cancel
              </button>
              <button
                className="rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
                onClick={handleCreate}
                disabled={submitting}
              >
                {submitting ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewModal && viewPurchase && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="rounded-theme-lg bg-surface shadow-theme-lg w-[520px] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-theme">
              <h2 className="text-lg font-semibold text-fg">Purchase Order — {viewPurchase.poNumber}</h2>
              <button
                className="w-7 h-7 rounded-md bg-surface-alt flex items-center justify-center text-muted hover:text-fg transition-colors"
                onClick={() => setViewModal(false)}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="px-6 py-5">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Supplier</div>
                  <div className="text-sm font-medium text-fg">{getSupplierName(viewPurchase.supplierId)}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Date</div>
                  <div className="text-sm text-fg">{new Date(viewPurchase.createdAt).toLocaleDateString()}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Status</div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadge(viewPurchase.status)}`}>
                    {viewPurchase.status === 'received' ? 'Received' : viewPurchase.status === 'pending' ? 'Pending' : 'Cancelled'}
                  </span>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">Payment</div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${getPaymentBadge(viewPurchase.paid || 0, viewPurchase.total).cls}`}>
                    {getPaymentBadge(viewPurchase.paid || 0, viewPurchase.total).label}
                  </span>
                </div>
              </div>

              {viewPurchase.items && viewPurchase.items.length > 0 && (
                <div className="mb-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Items</div>
                  <div className="rounded-theme border border-theme overflow-hidden">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="bg-surface-alt border-b border-theme">
                          <th className="text-left px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Product</th>
                          <th className="text-right px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Qty</th>
                          <th className="text-right px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Cost</th>
                          <th className="text-right px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewPurchase.items.map((item: any, idx: number) => (
                          <tr key={idx} className="border-b border-theme last:border-b-0">
                            <td className="px-3 py-2 text-sm text-fg">{item.product?.name || products.find((p) => p.id === item.productId)?.name || '—'}</td>
                            <td className="px-3 py-2 text-sm font-mono text-right text-fg">{item.quantity}</td>
                            <td className="px-3 py-2 text-sm font-mono text-right text-fg">PKR {item.unitPrice.toLocaleString()}</td>
                            <td className="px-3 py-2 text-sm font-mono text-right text-fg">PKR {(item.quantity * item.unitPrice).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="rounded-theme border border-theme bg-surface-alt p-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted">Subtotal</span>
                  <span className="font-mono text-fg">PKR {viewPurchase.subtotal.toLocaleString()}</span>
                </div>
                {viewPurchase.discount > 0 && (
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted">Discount</span>
                    <span className="font-mono text-red">- PKR {viewPurchase.discount.toLocaleString()}</span>
                  </div>
                )}
                {viewPurchase.tax > 0 && (
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted">Tax</span>
                    <span className="font-mono text-fg">PKR {viewPurchase.tax.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted">Paid</span>
                  <span className="font-mono text-accent">PKR {(viewPurchase.paid || 0).toLocaleString()}</span>
                </div>
                {viewPurchase.due > 0 && (
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted">Due</span>
                    <span className="font-mono text-red">PKR {viewPurchase.due.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold border-t border-theme pt-1 mt-1">
                  <span className="text-fg">Grand Total</span>
                  <span className="font-mono text-fg">PKR {viewPurchase.total.toLocaleString()}</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end px-6 py-4 border-t border-theme">
              <button
                className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
                onClick={() => setViewModal(false)}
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
