import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { productsApi, categoriesApi, brandsApi } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { Product, ProductCategory, Brand } from '@/types';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  sku: z.string().min(1, 'SKU is required'),
  barcode: z.string().optional(),
  categoryId: z.coerce.number().min(1, 'Category is required'),
  brandId: z.coerce.number().optional().nullable(),
  unit: z.string().min(1, 'Unit is required'),
  costPrice: z.coerce.number().min(0, 'Purchase price must be positive'),
  salePrice: z.coerce.number().min(0, 'Selling price must be positive'),
  wholesalePrice: z.coerce.number().optional().nullable(),
  taxRate: z.coerce.number().min(0).max(100).optional(),
  stock: z.coerce.number().min(0, 'Stock must be positive'),
  minStock: z.coerce.number().min(0).optional(),
  description: z.string().optional(),
});

type ProductForm = z.infer<typeof productSchema>;

const units = ['Piece', 'Kg', 'Litre', 'Box', 'Pack', 'Dozen', 'Meter', 'Roll'];

function generateBarcode(): string {
  return Array.from({ length: 13 }, () => Math.floor(Math.random() * 10)).join('');
}

function getStockStatus(product: Product): { label: string; className: string } {
  if (product.stock <= 0) return { label: 'Out of Stock', className: 'bg-red-light text-red' };
  if (product.stock <= product.minStock) return { label: 'Low Stock', className: 'bg-orange-light text-orange' };
  return { label: 'In Stock', className: 'bg-accent-light text-accent' };
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      unit: 'Piece',
      costPrice: 0,
      salePrice: 0,
      stock: 0,
      minStock: 10,
      taxRate: 17,
    },
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadProducts();
  }, [search, activeTab]);

  async function loadData() {
    try {
      setLoading(true);
      const [catRes, brandRes] = await Promise.all([categoriesApi.getAll(), brandsApi.getAll()]);
      if (catRes.success) setCategories(catRes.data);
      if (brandRes.success) setBrands(brandRes.data);
      await loadProducts();
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }

  async function loadProducts() {
    try {
      const params: any = { limit: 500 };
      if (search) params.search = search;
      const res = await productsApi.getAll(params);
      if (res.success) setProducts(res.data.data);
    } catch (err) {
      console.error('Failed to load products:', err);
    }
  }

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      switch (activeTab) {
        case 'active':
          return p.isActive && p.stock > 0;
        case 'low-stock':
          return p.isActive && p.stock > 0 && p.stock <= p.minStock;
        case 'out-of-stock':
          return p.stock <= 0;
        case 'archived':
          return !p.isActive;
        default:
          return true;
      }
    });
  }, [products, activeTab]);

  const onSubmit = async (data: ProductForm) => {
    try {
      await productsApi.create({
        name: data.name,
        sku: data.sku,
        barcode: data.barcode || null,
        categoryId: data.categoryId,
        brandId: data.brandId || null,
        unit: data.unit,
        costPrice: data.costPrice,
        salePrice: data.salePrice,
        stock: data.stock,
        minStock: data.minStock || 10,
        description: data.description || null,
      });
      setShowAddModal(false);
      reset();
      await loadProducts();
    } catch (err) {
      console.error('Failed to create product:', err);
    }
  };

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'low-stock', label: 'Low Stock' },
    { key: 'out-of-stock', label: 'Out of Stock' },
    { key: 'archived', label: 'Archived' },
  ];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-fg">Products</h1>
        <div className="flex gap-2">
          <button className="flex items-center gap-1.5 rounded-theme border border-theme bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-surface-alt">
            📥 Import
          </button>
          <button className="flex items-center gap-1.5 rounded-theme border border-theme bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-surface-alt">
            📤 Export
          </button>
          <button
            onClick={() => {
              reset();
              setValue('barcode', generateBarcode());
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
          >
            + Add Product
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4">
        <div className="relative max-w-md">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-theme border border-theme bg-surface py-2 pl-9 pr-3 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-5 flex gap-0.5 border-b border-theme">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'border-accent text-accent'
                : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-theme-lg border border-theme bg-surface shadow-theme">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-theme bg-surface-alt">
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Image</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Product</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">SKU</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Barcode</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Category</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Purchase</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Selling</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Stock</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-muted">
                    <div className="text-3xl mb-2">📦</div>
                    <div className="font-medium text-fg">No products found</div>
                    <div className="text-sm">Try adjusting your search or filters</div>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const status = getStockStatus(product);
                  return (
                    <tr key={product.id} className="border-b border-theme last:border-b-0 hover:bg-surface-alt/50">
                      <td className="px-4 py-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-surface-alt text-lg">
                          {product.image || '📦'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-fg">{product.name}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-fg">{product.sku}</td>
                      <td className="px-4 py-3 font-mono text-sm text-fg">{product.barcode || '—'}</td>
                      <td className="px-4 py-3 text-sm text-fg">{product.category?.name || '—'}</td>
                      <td className="px-4 py-3 font-mono text-sm text-fg">{formatCurrency(product.costPrice)}</td>
                      <td className="px-4 py-3 font-mono text-sm text-fg">{formatCurrency(product.salePrice)}</td>
                      <td className="px-4 py-3 text-sm text-fg">{product.stock}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button className="rounded-theme border border-theme bg-surface px-2.5 py-1 text-xs font-medium text-fg hover:bg-surface-alt">
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAddModal(false)}>
          <div
            className="w-[560px] max-h-[90vh] overflow-y-auto rounded-theme-lg bg-surface shadow-theme-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-theme px-6 py-5">
              <h2 className="text-lg font-semibold text-fg">Add Product</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-alt text-fg hover:bg-surface-alt/80"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="px-6 py-5">
                {/* Row 1 */}
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Product Name</label>
                    <input
                      {...register('name')}
                      placeholder="e.g. Coca Cola 1.5L"
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                    {errors.name && <p className="mt-1 text-xs text-red">{errors.name.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">SKU</label>
                    <input
                      {...register('sku')}
                      placeholder="e.g. CC-1500"
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                    {errors.sku && <p className="mt-1 text-xs text-red">{errors.sku.message}</p>}
                  </div>
                </div>

                {/* Row 2 */}
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Barcode</label>
                    <div className="flex gap-2">
                      <input
                        {...register('barcode')}
                        placeholder="Auto-generate or enter"
                        className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      />
                      <button
                        type="button"
                        onClick={() => setValue('barcode', generateBarcode())}
                        className="flex-shrink-0 rounded-theme border border-theme bg-surface px-3 py-2 text-xs font-medium text-fg hover:bg-surface-alt"
                      >
                        Generate
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Category</label>
                    <select
                      {...register('categoryId')}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    >
                      <option value="">Select category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                    {errors.categoryId && <p className="mt-1 text-xs text-red">{errors.categoryId.message}</p>}
                  </div>
                </div>

                {/* Row 3 */}
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Brand</label>
                    <input
                      {...register('brandId')}
                      placeholder="e.g. Coca Cola"
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Unit</label>
                    <select
                      {...register('unit')}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    >
                      {units.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Row 4 */}
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Purchase Price (PKR)</label>
                    <input
                      type="number"
                      {...register('costPrice')}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                    {errors.costPrice && <p className="mt-1 text-xs text-red">{errors.costPrice.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Selling Price (PKR)</label>
                    <input
                      type="number"
                      {...register('salePrice')}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                    {errors.salePrice && <p className="mt-1 text-xs text-red">{errors.salePrice.message}</p>}
                  </div>
                </div>

                {/* Row 5 */}
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Wholesale Price (PKR)</label>
                    <input
                      type="number"
                      {...register('wholesalePrice')}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Tax (%)</label>
                    <input
                      type="number"
                      {...register('taxRate')}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>

                {/* Row 6 */}
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Opening Stock</label>
                    <input
                      type="number"
                      {...register('stock')}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                    {errors.stock && <p className="mt-1 text-xs text-red">{errors.stock.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Minimum Stock</label>
                    <input
                      type="number"
                      {...register('minStock')}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>

                {/* Row 7 */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Description</label>
                  <textarea
                    {...register('description')}
                    rows={3}
                    placeholder="Optional product description"
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-theme px-6 py-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-40"
                >
                  {isSubmitting ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
