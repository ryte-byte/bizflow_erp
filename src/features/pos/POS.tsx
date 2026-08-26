import { useState, useEffect, useMemo, useCallback } from 'react';
import { productsApi, customersApi, salesApi, categoriesApi, brandsApi } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { Product, Customer, ProductCategory, Brand } from '@/types';

interface CartItem {
  id: number;
  name: string;
  sku: string;
  price: number;
  qty: number;
  stock: number;
}

type PaymentMethod = 'cash' | 'card' | 'bank' | 'mobile' | 'credit';

export default function POS() {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null);
  const [brandFilter, setBrandFilter] = useState<number | null>(null);
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Payment modal state
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [cashAmount, setCashAmount] = useState('');
  const [cardAmount, setCardAmount] = useState('');

  // Receipt modal state
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastSale, setLastSale] = useState<{ invoice: string; total: number; subtotal: number; tax: number } | null>(null);

  // Hold state
  const [heldCart, setHeldCart] = useState<CartItem[] | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [prodRes, custRes, catRes, brandRes] = await Promise.all([
        productsApi.getAll({ limit: 500 }),
        customersApi.getAll({ limit: 500 }),
        categoriesApi.getAll(),
        brandsApi.getAll(),
      ]);
      if (prodRes.success) setProducts(prodRes.data.data);
      if (custRes.success) setCustomers(custRes.data.data);
      if (catRes.success) setCategories(catRes.data);
      if (brandRes.success) setBrands(brandRes.data);
    } catch (err) {
      console.error('Failed to load POS data:', err);
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.sku.toLowerCase().includes(q) &&
          !(p.barcode && p.barcode.toLowerCase().includes(q))
        ) {
          return false;
        }
      }
      if (categoryFilter && p.categoryId !== categoryFilter) return false;
      if (brandFilter && p.brandId !== brandFilter) return false;
      return true;
    });
  }, [products, search, categoryFilter, brandFilter]);

  const addToCart = useCallback((product: Product) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === product.id);
      if (existing) {
        if (existing.qty >= existing.stock) return prev;
        return prev.map((c) => (c.id === product.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          sku: product.sku,
          price: product.salePrice,
          qty: 1,
          stock: product.stock,
        },
      ];
    });
  }, []);

  const updateQty = useCallback((id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: Math.max(0, c.qty + delta) } : c))
        .filter((c) => c.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((id: number) => {
    setCart((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setDiscount(0);
    setSelectedCustomer(null);
  }, []);

  const holdSale = useCallback(() => {
    if (cart.length === 0) return;
    setHeldCart([...cart]);
    clearCart();
  }, [cart, clearCart]);

  const restoreSale = useCallback(() => {
    if (heldCart) {
      setCart(heldCart);
      setHeldCart(null);
    }
  }, [heldCart]);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = Math.round(subtotal * 0.17);
  const total = subtotal + tax - discount;
  const totalItems = cart.reduce((s, c) => s + c.qty, 0);

  // Payment calculations
  const paidAmount = (parseInt(cashAmount) || 0) + (parseInt(cardAmount) || 0);
  const change = Math.max(0, paidAmount - total);

  const openPayment = useCallback(() => {
    if (cart.length === 0) return;
    setPaymentMethod('cash');
    setCashAmount(String(total));
    setCardAmount('0');
    setShowPayment(true);
  }, [cart, total]);

  const completeSale = useCallback(async () => {
    if (paidAmount < total && paymentMethod !== 'credit') return;
    try {
      const items = cart.map((item) => ({
        productId: item.id,
        quantity: item.qty,
        unitPrice: item.price,
      }));

      const payments: { amount: number; method: string }[] = [];
      if (paymentMethod === 'cash') {
        payments.push({ amount: paidAmount, method: 'cash' });
      } else if (paymentMethod === 'card') {
        payments.push({ amount: paidAmount, method: 'card' });
      } else if (paymentMethod === 'bank') {
        payments.push({ amount: paidAmount, method: 'bank' });
      } else if (paymentMethod === 'mobile') {
        payments.push({ amount: paidAmount, method: 'mobile' });
      } else if (paymentMethod === 'credit') {
        payments.push({ amount: 0, method: 'credit' });
      }

      await salesApi.create({
        customerId: selectedCustomer,
        items,
        payments,
        discount,
        taxRate: 17,
      } as any);

      setShowPayment(false);
      setLastSale({
        invoice: `INV-${Date.now().toString().slice(-6)}`,
        total,
        subtotal,
        tax,
      });
      setShowReceipt(true);
    } catch (err) {
      console.error('Failed to complete sale:', err);
    }
  }, [cart, selectedCustomer, discount, total, subtotal, tax, paidAmount, paymentMethod]);

  const newSale = useCallback(() => {
    setShowReceipt(false);
    setLastSale(null);
    clearCart();
  }, [clearCart]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Products */}
        <div className="flex flex-1 flex-col overflow-hidden border-r border-theme">
          {/* Toolbar */}
          <div className="flex items-center gap-2 border-b border-theme bg-surface p-3">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </span>
              <input
                type="text"
                placeholder="Search product by name, SKU or barcode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-theme border border-theme bg-surface-alt py-2 pl-9 pr-3 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>
            <button className="flex items-center gap-1.5 rounded-theme border border-theme bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-surface-alt">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75zM6.75 16.5h.75v.75h-.75v-.75zM16.5 6.75h.75v.75h-.75v-.75zM13.5 13.5h.75v.75h-.75v-.75zM13.5 19.5h.75v.75h-.75v-.75zM19.5 13.5h.75v.75h-.75v-.75zM19.5 19.5h.75v.75h-.75v-.75zM16.5 16.5h.75v.75h-.75v-.75z" />
              </svg>
              Scan
            </button>
            <select
              value={categoryFilter ?? ''}
              onChange={(e) => setCategoryFilter(e.target.value ? Number(e.target.value) : null)}
              className="rounded-md border border-theme bg-surface px-2.5 py-2 text-xs text-fg"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <select
              value={brandFilter ?? ''}
              onChange={(e) => setBrandFilter(e.target.value ? Number(e.target.value) : null)}
              className="rounded-md border border-theme bg-surface px-2.5 py-2 text-xs text-fg"
            >
              <option value="">All Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Product Grid */}
          <div className="flex-1 overflow-y-auto p-3">
            {filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted">
                <div className="mb-3 text-4xl">📦</div>
                <h3 className="text-lg font-semibold text-fg">No products found</h3>
                <p className="text-sm">Try adjusting your search or filters</p>
              </div>
            ) : (
              <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
                {filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className="group rounded-theme border border-theme bg-surface p-3 text-center transition-all hover:border-accent hover:shadow-[0_0_0_2px_var(--accent-light)]"
                  >
                    <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-lg bg-surface-alt text-3xl">
                      {product.image || '📦'}
                    </div>
                    <div className="mb-1 truncate text-xs font-semibold text-fg">{product.name}</div>
                    <div className="text-sm font-bold text-accent font-mono">{formatCurrency(product.salePrice)}</div>
                    <div className="mt-0.5 text-xs text-muted">Stock: {product.stock}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Cart */}
        <div className="flex w-[380px] flex-col overflow-hidden bg-surface">
          {/* Cart Header */}
          <div className="flex items-center justify-between border-b border-theme px-4 py-3">
            <h3 className="text-base font-semibold text-fg">Current Sale</h3>
            <span className="text-xs text-muted">{totalItems} items</span>
          </div>

          {/* Customer Selector */}
          <div className="flex items-center gap-2 border-b border-theme px-4 py-2.5">
            <svg className="h-4 w-4 flex-shrink-0 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            <select
              value={selectedCustomer ?? ''}
              onChange={(e) => setSelectedCustomer(e.target.value ? Number(e.target.value) : null)}
              className="w-full rounded-md border border-theme bg-surface-alt px-2.5 py-1.5 text-xs text-fg"
            >
              <option value="">Walk-in Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto px-4 py-2">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center text-muted">
                <div className="mb-3 text-4xl">🛒</div>
                <h3 className="text-base font-semibold text-fg">Cart is empty</h3>
                <p className="text-sm">Click on a product to add it</p>
                {heldCart && (
                  <button
                    onClick={restoreSale}
                    className="mt-3 rounded-theme bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent/20"
                  >
                    Restore held sale
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-0">
                {cart.map((item) => (
                  <div key={item.id} className="grid items-center gap-2.5 border-b border-theme py-2.5 text-sm" style={{ gridTemplateColumns: '1fr auto auto auto' }}>
                    <div className="min-w-0">
                      <div className="truncate font-medium text-fg">{item.name}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateQty(item.id, -1)}
                        className="flex h-[22px] w-[22px] items-center justify-center rounded border border-theme bg-surface text-xs hover:bg-surface-alt"
                      >
                        −
                      </button>
                      <span className="min-w-[20px] text-center text-sm font-semibold">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.id, 1)}
                        disabled={item.qty >= item.stock}
                        className="flex h-[22px] w-[22px] items-center justify-center rounded border border-theme bg-surface text-xs hover:bg-surface-alt disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    <div className="font-mono text-sm font-semibold text-fg">{formatCurrency(item.price * item.qty)}</div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-red hover:text-red/80 text-sm"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Discount */}
          {cart.length > 0 && (
            <div className="flex items-center gap-2 border-t border-theme px-4 py-2">
              <span className="text-xs text-muted">Discount:</span>
              <input
                type="number"
                value={discount || ''}
                onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                placeholder="0"
                className="w-24 rounded border border-theme bg-surface-alt px-2 py-1 text-xs font-mono text-fg outline-none focus:border-accent"
              />
              <span className="text-xs text-muted">PKR</span>
            </div>
          )}

          {/* Summary */}
          {cart.length > 0 && (
            <div className="border-t border-theme px-4 py-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="font-mono text-fg">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted">Discount</span>
                <span className="font-mono text-red">- {formatCurrency(discount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted">Tax (17%)</span>
                <span className="font-mono text-fg">{formatCurrency(tax)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-theme pt-2 text-base font-bold">
                <span className="text-fg">Grand Total</span>
                <span className="font-mono text-fg">{formatCurrency(total)}</span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 border-t border-theme px-4 py-3">
            <button
              onClick={holdSale}
              disabled={cart.length === 0}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-theme border border-theme bg-surface py-2.5 text-sm font-medium text-fg hover:bg-surface-alt disabled:opacity-40"
            >
              ⏸ Hold
            </button>
            <button
              onClick={clearCart}
              disabled={cart.length === 0}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-theme border border-red bg-red py-2.5 text-sm font-medium text-white hover:bg-red/90 disabled:opacity-40"
            >
              ✕ Clear
            </button>
            <button
              onClick={openPayment}
              disabled={cart.length === 0}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-theme bg-accent py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40"
            >
              💳 PAY NOW
            </button>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowPayment(false)}>
          <div
            className="w-[480px] max-h-[90vh] overflow-y-auto rounded-theme-lg bg-surface shadow-theme-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-theme px-6 py-5">
              <h2 className="text-lg font-semibold text-fg">💳 Payment</h2>
              <button
                onClick={() => setShowPayment(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-alt text-fg hover:bg-surface-alt/80"
              >
                ✕
              </button>
            </div>
            <div className="px-6 py-5">
              {/* Amount Due */}
              <div className="mb-5 text-center">
                <div className="text-xs text-muted">Amount Due</div>
                <div className="mt-1 text-3xl font-bold font-mono text-fg">{formatCurrency(total)}</div>
              </div>

              {/* Payment Methods */}
              <div className="mb-5 grid grid-cols-2 gap-2.5">
                {([
                  { key: 'cash', icon: '💵', label: 'Cash' },
                  { key: 'card', icon: '💳', label: 'Card' },
                  { key: 'bank', icon: '🏦', label: 'Bank Transfer' },
                  { key: 'mobile', icon: '📱', label: 'Mobile Wallet' },
                  { key: 'credit', icon: '💰', label: 'Credit / Khata' },
                ] as const).map((m) => (
                  <button
                    key={m.key}
                    onClick={() => setPaymentMethod(m.key)}
                    className={`rounded-theme-lg border-2 p-4 text-center transition-all ${
                      paymentMethod === m.key
                        ? 'border-accent bg-accent-light'
                        : 'border-theme hover:border-accent'
                    }`}
                  >
                    <div className="mb-1.5 text-2xl">{m.icon}</div>
                    <div className="text-sm font-semibold text-fg">{m.label}</div>
                  </button>
                ))}
              </div>

              {/* Amount Inputs */}
              <div className="mb-4 grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Cash Amount</label>
                  <input
                    type="number"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(e.target.value)}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm font-mono text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Card Amount</label>
                  <input
                    type="number"
                    value={cardAmount}
                    onChange={(e) => setCardAmount(e.target.value)}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm font-mono text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>

              {/* Totals */}
              <div className="space-y-3 border-t border-theme pt-4">
                <div className="flex justify-between text-sm">
                  <span>Total:</span>
                  <strong className="font-mono text-fg">{formatCurrency(total)}</strong>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Paid:</span>
                  <span className="font-mono text-fg">{formatCurrency(paidAmount)}</span>
                </div>
                <div className="flex justify-between text-base font-bold">
                  <span>Change:</span>
                  <span className="font-mono text-accent">{formatCurrency(change)}</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-theme px-6 py-4">
              <button
                onClick={() => setShowPayment(false)}
                className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt"
              >
                Cancel
              </button>
              <button
                onClick={completeSale}
                disabled={paidAmount < total && paymentMethod !== 'credit'}
                className="rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40"
              >
                ✓ Complete Sale
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceipt && lastSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={newSale}>
          <div
            className="w-[480px] max-h-[90vh] overflow-y-auto rounded-theme-lg bg-surface shadow-theme-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-8">
              <div className="mx-auto max-w-[360px] text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-3xl text-white">
                  ✓
                </div>
                <h2 className="mb-1 text-xl font-semibold text-fg">Sale Completed</h2>
                <div className="mb-4 text-sm text-muted">{lastSale.invoice}</div>
                <div className="mb-6 text-3xl font-bold font-mono text-fg">{formatCurrency(lastSale.total)}</div>

                {/* Receipt Preview */}
                <div className="mb-6 rounded-theme border border-theme bg-surface-alt p-5 text-left font-mono text-xs leading-relaxed">
                  <div className="mb-3 text-center">
                    <div className="text-sm font-bold text-fg">Haseeb General Store</div>
                    <div className="text-muted">Blue Area, G-8, Islamabad</div>
                    <div className="text-muted">Ph: 0300-1234567</div>
                  </div>
                  <div className="border-t border-dashed border-theme pt-2">
                    {cart.map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span>{item.name} × {item.qty}</span>
                        <span>{formatCurrency(item.price * item.qty)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 border-t border-dashed border-theme pt-2">
                    <div className="flex justify-between"><span>Subtotal:</span><span>{formatCurrency(lastSale.subtotal)}</span></div>
                    <div className="flex justify-between"><span>Tax:</span><span>{formatCurrency(lastSale.tax)}</span></div>
                    <div className="flex justify-between font-bold"><span>Total:</span><span>{formatCurrency(lastSale.total)}</span></div>
                  </div>
                  <div className="mt-3 text-center text-[10px] text-muted">Thank you for shopping with us!</div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap justify-center gap-2">
                  <button className="rounded-theme border border-theme bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-surface-alt">🖨 Print Receipt</button>
                  <button className="rounded-theme border border-theme bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-surface-alt">📥 Download PDF</button>
                  <button className="rounded-theme border border-theme bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-surface-alt">📤 Share</button>
                  <button onClick={newSale} className="rounded-theme bg-accent px-3 py-2 text-sm font-medium text-white hover:bg-accent-hover">New Sale</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
