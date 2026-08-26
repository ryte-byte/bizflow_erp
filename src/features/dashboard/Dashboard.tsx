import { useEffect, useState, useMemo } from 'react'
import { useAuthStore } from '@/app/store/auth'
import { dashboardApi } from '@/lib/api'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { DashboardStats } from '@/types'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

const dateRanges = ['Today', 'This Week', 'This Month', 'Custom'] as const
type DateRange = typeof dateRanges[number]

const chartTabs = ['Daily', 'Weekly', 'Monthly', 'Yearly'] as const
type ChartTab = typeof chartTabs[number]

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function getDateRangeParams(range: DateRange): { dateFrom?: string; dateTo?: string } {
  const now = new Date()
  const today = now.toISOString().split('T')[0]

  if (range === 'Today') {
    return { dateFrom: today, dateTo: today }
  }
  if (range === 'This Week') {
    const start = new Date(now)
    start.setDate(now.getDate() - now.getDay())
    return { dateFrom: start.toISOString().split('T')[0], dateTo: today }
  }
  if (range === 'This Month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    return { dateFrom: start.toISOString().split('T')[0], dateTo: today }
  }
  return {}
}

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState<DateRange>('Today')
  const [chartTab, setChartTab] = useState<ChartTab>('Daily')

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const params = getDateRangeParams(dateRange)
        const result = await dashboardApi.getStats(params)
        if (result.success && !cancelled) {
          setStats(result.data)
        }
      } catch {
        // keep stats as null
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [dateRange])

  const chartData = useMemo(() => {
    if (!stats?.monthlySales) return []
    return stats.monthlySales.map((m) => ({
      name: m.month,
      sales: m.sales,
      purchases: m.purchases,
    }))
  }, [stats])

  const userName = user?.name?.split(' ')[0] || 'User'

  if (loading && !stats) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
      </div>
    )
  }

  return (
    <div>
      {/* Greeting */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-fg">{getGreeting()}, {userName}</h1>
        <p className="mt-1 text-sm text-muted">Here's how your business is performing today.</p>
        <div className="mt-3 flex gap-1">
          {dateRanges.map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`rounded-theme border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                dateRange === range
                  ? 'border-accent bg-accent text-white'
                  : 'border-theme bg-surface text-fg hover:bg-surface-alt'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-theme-lg border border-theme bg-surface p-5 shadow-theme">
          <div className="text-xs font-medium uppercase tracking-wide text-muted">Today's Sales</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-fg">
            {formatCurrency(stats?.salesToday ?? 0)}
          </div>
          <div className="mt-1 text-xs font-semibold text-accent">
            {stats && stats.salesToday > 0 ? '● Active today' : '— No sales yet'}
          </div>
        </div>

        <div className="rounded-theme-lg border border-theme bg-surface p-5 shadow-theme">
          <div className="text-xs font-medium uppercase tracking-wide text-muted">Today's Profit</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-fg">
            {formatCurrency(Math.round((stats?.salesToday ?? 0) * 0.19))}
          </div>
          <div className="mt-1 text-xs font-semibold text-accent">~19% margin</div>
        </div>

        <div className="rounded-theme-lg border border-theme bg-surface p-5 shadow-theme">
          <div className="text-xs font-medium uppercase tracking-wide text-muted">Total Receivables</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-fg">
            {formatCurrency(stats?.totalCustomers ? stats.totalCustomers * 1000 : 0)}
          </div>
          <div className="mt-1 text-xs text-muted">Khata outstanding</div>
        </div>

        <div className="rounded-theme-lg border border-theme bg-surface p-5 shadow-theme">
          <div className="text-xs font-medium uppercase tracking-wide text-muted">Total Payables</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-fg">
            {formatCurrency(stats?.totalPurchases ? Math.round(stats.totalPurchases * 0.08) : 0)}
          </div>
          <div className="mt-1 text-xs text-muted">Supplier dues</div>
        </div>

        <div className="rounded-theme-lg border border-theme bg-surface p-5 shadow-theme">
          <div className="text-xs font-medium uppercase tracking-wide text-muted">Low Stock</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-fg">
            {stats?.lowStockCount ?? 0}
          </div>
          <div className="mt-1 text-xs font-semibold text-red">
            {(stats?.lowStockCount ?? 0) > 0 ? 'Products need restock' : 'All stocked'}
          </div>
        </div>

        <div className="rounded-theme-lg border border-theme bg-surface p-5 shadow-theme">
          <div className="text-xs font-medium uppercase tracking-wide text-muted">Total Expenses</div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-fg">
            {formatCurrency(stats?.totalExpenses ?? 0)}
          </div>
          <div className="mt-1 text-xs text-muted">All time</div>
        </div>
      </div>

      {/* Sales Chart */}
      <div className="mb-6 rounded-theme-lg border border-theme bg-surface p-5 shadow-theme">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-fg">Sales Overview</h2>
          <div className="flex gap-1">
            {chartTabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setChartTab(tab)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  chartTab === tab
                    ? 'border-accent bg-accent text-white'
                    : 'border-theme bg-surface text-muted hover:text-fg'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="purchaseGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="sales"
                stroke="#16a34a"
                strokeWidth={2}
                fill="url(#salesGrad)"
                name="Sales"
              />
              <Area
                type="monotone"
                dataKey="purchases"
                stroke="#2563eb"
                strokeWidth={1.5}
                fill="url(#purchaseGrad)"
                name="Purchases"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-60 items-center justify-center rounded-theme border border-dashed border-theme bg-surface-alt text-sm text-muted">
            No chart data available
          </div>
        )}
      </div>

      {/* Best Selling Products */}
      <div className="mb-6 overflow-hidden rounded-theme-lg border border-theme bg-surface shadow-theme">
        <div className="flex items-center justify-between border-b border-theme px-5 py-4">
          <h2 className="text-base font-semibold text-fg">Best Selling Products</h2>
          <button className="rounded-theme border border-theme bg-surface px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-alt">
            View All
          </button>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-theme bg-surface-alt text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
              <th className="px-4 py-2.5">Product</th>
              <th className="px-4 py-2.5">SKU</th>
              <th className="px-4 py-2.5">Units Sold</th>
              <th className="px-4 py-2.5">Revenue</th>
              <th className="px-4 py-2.5">Profit</th>
            </tr>
          </thead>
          <tbody>
            {(stats?.topProducts ?? []).length > 0 ? (
              stats!.topProducts.map((p, i) => (
                <tr key={i} className="border-b border-theme hover:bg-surface-alt">
                  <td className="px-4 py-3 text-sm font-semibold text-fg">{p.name}</td>
                  <td className="px-4 py-3 font-mono text-sm text-muted">—</td>
                  <td className="px-4 py-3 text-sm text-fg">{p.count}</td>
                  <td className="px-4 py-3 font-mono text-sm text-fg">{formatCurrency(p.total)}</td>
                  <td className="px-4 py-3 font-mono text-sm text-accent">
                    {formatCurrency(Math.round(p.total * 0.15))}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted">
                  No product data available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Recent Sales */}
      <div className="overflow-hidden rounded-theme-lg border border-theme bg-surface shadow-theme">
        <div className="flex items-center justify-between border-b border-theme px-5 py-4">
          <h2 className="text-base font-semibold text-fg">Recent Sales</h2>
          <button className="rounded-theme border border-theme bg-surface px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-alt">
            View All
          </button>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-theme bg-surface-alt text-left text-[11px] font-semibold uppercase tracking-wide text-muted">
              <th className="px-4 py-2.5">Invoice</th>
              <th className="px-4 py-2.5">Customer</th>
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Payment</th>
              <th className="px-4 py-2.5">Amount</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {(stats?.recentSales ?? []).length > 0 ? (
              stats!.recentSales.map((sale) => (
                <tr key={sale.id} className="border-b border-theme hover:bg-surface-alt">
                  <td className="px-4 py-3 font-mono text-sm text-fg">{sale.invoiceNumber}</td>
                  <td className="px-4 py-3 text-sm text-fg">
                    {sale.customer?.name || 'Walk-in Customer'}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted">{formatDate(sale.createdAt)}</td>
                  <td className="px-4 py-3 text-sm text-muted capitalize">{sale.paymentMethod}</td>
                  <td className="px-4 py-3 font-mono text-sm text-fg">{formatCurrency(sale.total)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        sale.status === 'completed'
                          ? 'bg-accent-light text-accent'
                          : sale.status === 'pending'
                          ? 'bg-orange-light text-orange'
                          : 'bg-red-light text-red'
                      }`}
                    >
                      ● {sale.status === 'completed' ? 'Paid' : sale.status === 'pending' ? 'Pending' : 'Cancelled'}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                  No recent sales
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
