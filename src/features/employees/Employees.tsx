import { useState, useEffect } from 'react'
import { employeesApi, attendanceApi, branchesApi } from '@/lib/api'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import type { Employee, Attendance, Branch } from '@/types'

const roleOptions = ['Cashier', 'Manager', 'Inventory', 'Accountant']

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [attendance, setAttendance] = useState<Attendance[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    position: '',
    salary: '',
    branchId: '',
    hireDate: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadAll()
  }, [])

  async function loadAll() {
    setLoading(true)
    try {
      const [empRes, attRes, branchRes] = await Promise.all([
        employeesApi.getAll({ limit: 100 }),
        attendanceApi.getAll({ date: new Date().toISOString().split('T')[0] }),
        branchesApi.getAll(),
      ])
      if (empRes.success) setEmployees(empRes.data.data)
      if (attRes.success) setAttendance(attRes.data)
      if (branchRes.success) setBranches(branchRes.data)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  function getAttendance(employeeId: number): string {
    const att = attendance.find((a) => a.employeeId === employeeId)
    return att?.status || 'absent'
  }

  async function handleSave() {
    if (!form.name || !form.phone || !form.position || !form.branchId) return
    setSaving(true)
    try {
      await employeesApi.create({
        name: form.name,
        phone: form.phone,
        email: form.email || null,
        position: form.position,
        salary: Number(form.salary) || 0,
        branchId: Number(form.branchId),
        hireDate: form.hireDate || new Date().toISOString().split('T')[0],
      })
      setShowModal(false)
      setForm({ name: '', phone: '', email: '', position: '', salary: '', branchId: '', hireDate: '' })
      await loadAll()
    } catch {
      // silent
    } finally {
      setSaving(false)
    }
  }

  function getBranchName(branchId: number): string {
    return branches.find((b) => b.id === branchId)?.name || '—'
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-fg">Employees</h1>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Employee
        </button>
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
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Name</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Phone</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Role</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Salary</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Branch</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Joining Date</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Attendance</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => {
                const att = getAttendance(emp.id)
                return (
                  <tr key={emp.id} className="border-b border-theme last:border-0 hover:bg-surface-alt">
                    <td className="px-4 py-3 text-sm font-medium text-fg">{emp.name}</td>
                    <td className="px-4 py-3 text-sm text-fg">{emp.phone}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-blue-light px-2.5 py-0.5 text-xs font-medium text-blue">
                        {emp.position}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-fg">{formatCurrency(emp.salary)}</td>
                    <td className="px-4 py-3 text-sm text-fg">{getBranchName(emp.branchId)}</td>
                    <td className="px-4 py-3 text-sm text-fg">{formatDate(emp.hireDate)}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
                        emp.isActive ? 'bg-accent-light text-accent' : 'bg-red-light text-red'
                      )}>
                        {emp.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
                        att === 'present' ? 'bg-accent-light text-accent' :
                        att === 'late' ? 'bg-orange-light text-orange' :
                        'bg-red-light text-red'
                      )}>
                        {att === 'present' ? 'Present' : att === 'late' ? 'Late' : 'Absent'}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {employees.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-muted">
                    No employees found. Click "Add Employee" to get started.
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
              <h2 className="text-lg font-semibold text-fg">Add Employee</h2>
              <button
                onClick={() => setShowModal(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-alt text-muted hover:text-fg"
              >
                ✕
              </button>
            </div>
            <div className="px-6 py-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    placeholder="e.g. Ali Raza"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    placeholder="0301-1234567"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Role</label>
                  <select
                    value={form.position}
                    onChange={(e) => setForm({ ...form, position: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  >
                    <option value="">Select role</option>
                    {roleOptions.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Salary (PKR)</label>
                  <input
                    type="number"
                    value={form.salary}
                    onChange={(e) => setForm({ ...form, salary: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Branch</label>
                  <select
                    value={form.branchId}
                    onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  >
                    <option value="">Select branch</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Joining Date</label>
                  <input
                    type="date"
                    value={form.hireDate}
                    onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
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
                disabled={saving || !form.name || !form.phone || !form.position || !form.branchId}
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
