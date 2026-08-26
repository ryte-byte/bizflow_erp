import { useState, useEffect } from 'react'
import { branchesApi } from '@/lib/api'
import { formatCurrency, cn } from '@/lib/utils'
import type { Branch } from '@/types'

interface BranchWithStats extends Branch {
  employeeCount?: number
  todaySales?: number
  managerName?: string
}

export default function Branches() {
  const [branches, setBranches] = useState<BranchWithStats[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', address: '', phone: '', managerId: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadBranches()
  }, [])

  async function loadBranches() {
    setLoading(true)
    try {
      const res = await branchesApi.getAll()
      if (res.success) {
        setBranches(res.data.map((b) => ({ ...b, employeeCount: 0, todaySales: 0, managerName: '—' })))
      }
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!form.name) return
    setSaving(true)
    try {
      await branchesApi.create({
        name: form.name,
        address: form.address,
        phone: form.phone,
      })
      setShowModal(false)
      setForm({ name: '', address: '', phone: '', managerId: '' })
      await loadBranches()
    } catch {
      // silent
    } finally {
      setSaving(false)
    }
  }

  const totalBranches = branches.length
  const totalEmployees = branches.reduce((sum, b) => sum + (b.employeeCount || 0), 0)
  const totalSales = branches.reduce((sum, b) => sum + (b.todaySales || 0), 0)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-fg">Branches</h1>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Branch
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Branches</div>
          <div className="mt-1 font-mono text-2xl font-bold text-fg">{totalBranches}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Total Employees</div>
          <div className="mt-1 font-mono text-2xl font-bold text-fg">{totalEmployees}</div>
        </div>
        <div className="rounded-theme-lg border border-theme bg-surface p-4 shadow-theme">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Today's Sales (All)</div>
          <div className="mt-1 font-mono text-2xl font-bold text-accent">{formatCurrency(totalSales)}</div>
        </div>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-theme-lg border border-theme bg-surface shadow-theme">
          <table className="w-full">
            <thead>
              <tr className="border-b border-theme bg-surface-alt">
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Branch</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Address</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Manager</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Employees</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Today's Sales</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {branches.map((branch) => (
                <tr key={branch.id} className="border-b border-theme last:border-0 hover:bg-surface-alt">
                  <td className="px-4 py-3 text-sm font-medium text-fg">{branch.name}</td>
                  <td className="px-4 py-3 text-sm text-fg">{branch.address}</td>
                  <td className="px-4 py-3 text-sm text-fg">{branch.managerName}</td>
                  <td className="px-4 py-3 text-sm text-fg">{branch.employeeCount}</td>
                  <td className="px-4 py-3 font-mono text-sm text-fg">{formatCurrency(branch.todaySales || 0)}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-light px-2.5 py-0.5 text-xs font-medium text-accent">
                      Active
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button className="rounded-theme border border-theme bg-surface px-3 py-1.5 text-xs font-medium text-fg hover:bg-surface-alt transition-colors">
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
              {branches.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-muted">
                    No branches found. Click "Add Branch" to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowModal(false)}>
          <div
            className="w-full max-w-lg rounded-theme-lg border border-theme bg-surface shadow-theme-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-theme px-6 py-4">
              <h2 className="text-lg font-semibold text-fg">Add Branch</h2>
              <button
                onClick={() => setShowModal(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-alt text-muted hover:text-fg"
              >
                ✕
              </button>
            </div>
            <div className="px-6 py-5">
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Branch Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    placeholder="e.g. Main Branch"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    placeholder="e.g. Blue Area, Islamabad"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    placeholder="0300-1234567"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Manager (User)</label>
                  <select
                    value={form.managerId}
                    onChange={(e) => setForm({ ...form, managerId: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  >
                    <option value="">Select manager</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-theme px-6 py-4">
              <button
                onClick={() => setShowModal(false)}
                className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !form.name}
                className="rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
