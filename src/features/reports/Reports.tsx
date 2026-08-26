import { useState, useEffect } from 'react'
import { reportsApi } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { cn } from '@/lib/utils'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts'

type ReportCategory = 'sales' | 'inventory' | 'financial' | 'customer' | 'supplier' | null

const reportCards: { key: ReportCategory; icon: string; label: string; items: string }[] = [
  { key: 'sales', icon: '📊', label: 'Sales Reports', items: 'Daily, Monthly, by Product, by Category, by Employee, by Customer' },
  { key: 'inventory', icon: '📦', label: 'Inventory Reports', items: 'Stock Report, Low Stock, Stock Valuation, Stock Movement' },
  { key: 'financial', icon: '💰', label: 'Financial Reports', items: 'Profit & Loss, Revenue, Expenses, Receivables, Payables, Cash Flow' },
  { key: 'customer', icon: '👥', label: 'Customer Reports', items: 'Purchases, Credit Customers, Outstanding Khata' },
  { key: 'supplier', icon: '🚚', label: 'Supplier Reports', items: 'Purchase History, Outstanding Payables' },
]

export default function Reports() {
  const [selectedReport, setSelectedReport] = useState<ReportCategory>(null)
  const [salesData, setSalesData] = useState<any>(null)
  const [inventoryData, setInventoryData] = useState<any>(null)
  const [financialData, setFinancialData] = useState<any>(null)
  const [khataData, setKhataData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!selectedReport) return
    setLoading(true)
    const load = async () => {
      try {
        switch (selectedReport) {
          case 'sales': {
            const res = await reportsApi.getSalesReport()
            if (res.success) setSalesData(res.data)
            break
          }
          case 'inventory': {
            const res = await reportsApi.getInventoryReport()
            if (res.success) setInventoryData(res.data)
            break
          }
          case 'financial': {
            const res = await reportsApi.getFinancialReport()
            if (res.success) setFinancialData(res.data)
            break
          }
          case 'customer':
          case 'supplier': {
            const res = await reportsApi.getKhataReport()
            if (res.success) setKhataData(res.data)
            break
          }
        }
      } catch {
        // silent
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [selectedReport])

  const chartData = salesData?.monthlySales?.map((m: any) => ({
    name: m.month,
    sales: m.sales,
    purchases: m.purchases,
  })) || []

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-fg">Reports</h1>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-2 rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Export PDF
          </button>
          <button className="inline-flex items-center gap-2 rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Export Excel
          </button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {reportCards.map((card) => (
          <button
            key={card.key}
            onClick={() => setSelectedReport(selectedReport === card.key ? null : card.key)}
            className={cn(
              'rounded-theme-lg border-2 bg-surface p-4 text-left shadow-theme transition-all hover:shadow-theme-lg',
              selectedReport === card.key
                ? 'border-accent'
                : 'border-transparent hover:border-accent'
            )}
          >
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              {card.icon} {card.label}
            </div>
            <div className="text-sm text-fg">{card.items}</div>
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex h-40 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
        </div>
      )}

      {selectedReport === 'sales' && !loading && salesData && (
        <div className="space-y-6">
          <div className="rounded-theme-lg border border-theme bg-surface p-6 shadow-theme">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-fg">Sales Report — This Month</h2>
            </div>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="sales" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="purchases" fill="var(--blue)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-60 items-center justify-center rounded-theme bg-surface-alt text-muted">
                No chart data available
              </div>
            )}
          </div>

          {salesData.summary && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Sales</div>
                <div className="mt-1 font-mono text-xl font-bold text-fg">{formatCurrency(salesData.summary.totalSales || 0)}</div>
              </div>
              <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Profit</div>
                <div className="mt-1 font-mono text-xl font-bold text-accent">{formatCurrency(salesData.summary.totalProfit || 0)}</div>
              </div>
              <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Transactions</div>
                <div className="mt-1 font-mono text-xl font-bold text-fg">{salesData.summary.totalTransactions || 0}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {selectedReport === 'inventory' && !loading && inventoryData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Products</div>
              <div className="mt-1 font-mono text-xl font-bold text-fg">{inventoryData.totalProducts || 0}</div>
            </div>
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Stock Value</div>
              <div className="mt-1 font-mono text-xl font-bold text-accent">{formatCurrency(inventoryData.totalStockValue || 0)}</div>
            </div>
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Low Stock</div>
              <div className="mt-1 font-mono text-xl font-bold text-orange">{inventoryData.lowStockCount || 0}</div>
            </div>
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Out of Stock</div>
              <div className="mt-1 font-mono text-xl font-bold text-red">{inventoryData.outOfStockCount || 0}</div>
            </div>
          </div>

          {inventoryData.items?.length > 0 && (
            <div className="overflow-hidden rounded-theme-lg border border-theme bg-surface shadow-theme">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-theme bg-surface-alt">
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Product</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Stock</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Min Stock</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Value</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryData.items.map((item: any) => (
                    <tr key={item.id} className="border-b border-theme last:border-0 hover:bg-surface-alt">
                      <td className="px-4 py-3 text-sm font-medium text-fg">{item.name}</td>
                      <td className="px-4 py-3 font-mono text-sm text-fg">{item.stock}</td>
                      <td className="px-4 py-3 font-mono text-sm text-fg">{item.minStock}</td>
                      <td className="px-4 py-3 font-mono text-sm text-fg">{formatCurrency(item.stockValue || 0)}</td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
                          item.stock === 0 ? 'bg-red-light text-red' :
                          item.stock <= item.minStock ? 'bg-orange-light text-orange' :
                          'bg-accent-light text-accent'
                        )}>
                          {item.stock === 0 ? 'Out of Stock' : item.stock <= item.minStock ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedReport === 'financial' && !loading && financialData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Revenue</div>
              <div className="mt-1 font-mono text-xl font-bold text-accent">{formatCurrency(financialData.totalRevenue || 0)}</div>
            </div>
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Expenses</div>
              <div className="mt-1 font-mono text-xl font-bold text-red">{formatCurrency(financialData.totalExpenses || 0)}</div>
            </div>
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Net Profit</div>
              <div className="mt-1 font-mono text-xl font-bold text-accent">{formatCurrency(financialData.netProfit || 0)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Receivables</div>
              <div className="mt-1 font-mono text-xl font-bold text-orange">{formatCurrency(financialData.receivables || 0)}</div>
            </div>
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Payables</div>
              <div className="mt-1 font-mono text-xl font-bold text-red">{formatCurrency(financialData.payables || 0)}</div>
            </div>
          </div>

          {financialData.expenseBreakdown?.length > 0 && (
            <div className="rounded-theme-lg border border-theme bg-surface p-6 shadow-theme">
              <h3 className="mb-4 text-sm font-semibold text-fg">Expense Breakdown</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={financialData.expenseBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="amount" fill="var(--red)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {(selectedReport === 'customer' || selectedReport === 'supplier') && !loading && khataData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Outstanding</div>
              <div className="mt-1 font-mono text-xl font-bold text-red">{formatCurrency(khataData.totalOutstanding || 0)}</div>
            </div>
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Credit</div>
              <div className="mt-1 font-mono text-xl font-bold text-orange">{formatCurrency(khataData.totalCredit || 0)}</div>
            </div>
            <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Paid</div>
              <div className="mt-1 font-mono text-xl font-bold text-accent">{formatCurrency(khataData.totalPaid || 0)}</div>
            </div>
          </div>

          {khataData.entries?.length > 0 && (
            <div className="overflow-hidden rounded-theme-lg border border-theme bg-surface shadow-theme">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-theme bg-surface-alt">
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Name</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Total Credit</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Paid</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Remaining</th>
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {khataData.entries.map((entry: any) => (
                    <tr key={entry.id} className="border-b border-theme last:border-0 hover:bg-surface-alt">
                      <td className="px-4 py-3 text-sm font-medium text-fg">{entry.name}</td>
                      <td className="px-4 py-3 font-mono text-sm text-fg">{formatCurrency(entry.totalCredit || 0)}</td>
                      <td className="px-4 py-3 font-mono text-sm text-accent">{formatCurrency(entry.paid || 0)}</td>
                      <td className="px-4 py-3 font-mono text-sm font-bold text-red">{formatCurrency(entry.remaining || 0)}</td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
                          entry.remaining === 0 ? 'bg-accent-light text-accent' :
                          entry.overdue ? 'bg-red-light text-red' :
                          'bg-orange-light text-orange'
                        )}>
                          {entry.remaining === 0 ? 'Cleared' : entry.overdue ? 'Overdue' : 'Pending'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedReport && !loading && (
        <div className="mt-6 rounded-theme-lg border border-theme bg-surface p-6 shadow-theme">
          <div className="chart-header mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-fg">Sales Report — This Month</h2>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Line type="monotone" dataKey="sales" stroke="var(--accent)" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-60 items-center justify-center rounded-theme bg-surface-alt text-muted">
              Chart data will appear when sales data is available
            </div>
          )}
        </div>
      )}
    </div>
  )
}
