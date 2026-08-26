import { useState, useEffect } from 'react'
import { settingsApi, backupApi } from '@/lib/api'
import { useAppStore } from '@/app/store/app'
import { cn } from '@/lib/utils'
import type { Company, User } from '@/types'

type SettingsTab = 'business' | 'pos' | 'users' | 'backup' | 'appearance'

export default function Settings() {
  const { theme, setTheme } = useAppStore()
  const [activeTab, setActiveTab] = useState<SettingsTab>('business')
  const [company, setCompany] = useState<Company | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [backing, setBacking] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    NTN: '',
  })
  const [lastBackup, setLastBackup] = useState<string | null>(null)

  useEffect(() => {
    loadCompany()
  }, [])

  async function loadCompany() {
    setLoading(true)
    try {
      const res = await settingsApi.getCompany()
      if (res.success) {
        setCompany(res.data)
        setForm({
          name: res.data.name || '',
          phone: res.data.phone || '',
          address: res.data.address || '',
          NTN: res.data.NTN || '',
        })
      }
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const res = await settingsApi.updateCompany({
        name: form.name,
        phone: form.phone,
        address: form.address,
        NTN: form.NTN,
      })
      if (res.success) setCompany(res.data)
    } catch {
      // silent
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateBackup() {
    setBacking(true)
    try {
      const res = await backupApi.create()
      if (res.success) {
        setLastBackup(new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }))
      }
    } catch {
      // silent
    } finally {
      setBacking(false)
    }
  }

  async function handleRestoreBackup() {
    setRestoring(true)
    try {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.db,.sqlite,.sqlite3'
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0]
        if (file) {
          await backupApi.restore({ path: file.name })
        }
        setRestoring(false)
      }
      input.click()
      if (!input.files?.length) setRestoring(false)
    } catch {
      setRestoring(false)
    }
  }

  const tabs: { key: SettingsTab; label: string }[] = [
    { key: 'business', label: 'Business Settings' },
    { key: 'pos', label: 'POS Settings' },
    { key: 'users', label: 'Users & Permissions' },
    { key: 'backup', label: 'Backup' },
    { key: 'appearance', label: 'Appearance' },
  ]

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-fg">Settings</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[200px_1fr]">
        <div className="flex flex-col gap-0.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'rounded-theme px-3.5 py-2.5 text-left text-sm font-medium transition-colors',
                activeTab === tab.key
                  ? 'bg-accent-light text-accent'
                  : 'text-muted hover:bg-surface-alt hover:text-fg'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="rounded-theme-lg border border-theme bg-surface p-6 shadow-theme">
          {activeTab === 'business' && (
            <div>
              <h2 className="mb-5 text-lg font-semibold text-fg">Business Settings</h2>
              {loading ? (
                <div className="flex h-40 items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Business Name</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Phone</label>
                      <input
                        type="text"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Address</label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Tax Number (NTN)</label>
                      <input
                        type="text"
                        value={form.NTN}
                        onChange={(e) => setForm({ ...form, NTN: e.target.value })}
                        className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Currency</label>
                      <select className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20">
                        <option>PKR — Pakistani Rupee</option>
                        <option>USD — US Dollar</option>
                      </select>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Tax Rate (%)</label>
                      <input
                        type="number"
                        defaultValue={17}
                        className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Default Payment Method</label>
                      <select className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20">
                        <option>Cash</option>
                        <option>Card</option>
                        <option>Mobile Wallet</option>
                      </select>
                    </div>
                  </div>
                  <div className="mt-5 flex gap-2">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      onClick={loadCompany}
                      className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'pos' && (
            <div>
              <h2 className="mb-5 text-lg font-semibold text-fg">POS Settings</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Receipt Footer Text</label>
                    <input
                      type="text"
                      defaultValue="Thank you for shopping with us!"
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Default Tax Rate (%)</label>
                    <input
                      type="number"
                      defaultValue={17}
                      className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Low Stock Warning Threshold</label>
                  <input
                    type="number"
                    defaultValue={10}
                    className="w-full rounded-theme border border-theme bg-surface px-3 py-2 text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <input type="checkbox" id="autoPrint" defaultChecked className="h-4 w-4 rounded border-theme accent-accent" />
                  <label htmlFor="autoPrint" className="text-sm text-fg cursor-pointer">Auto-print receipt after sale</label>
                </div>
                <div className="flex items-center gap-3">
                  <input type="checkbox" id="soundEnabled" defaultChecked className="h-4 w-4 rounded border-theme accent-accent" />
                  <label htmlFor="soundEnabled" className="text-sm text-fg cursor-pointer">Play sound on successful sale</label>
                </div>
                <button className="mt-4 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors">
                  Save POS Settings
                </button>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div>
              <h2 className="mb-5 text-lg font-semibold text-fg">Users & Permissions</h2>
              <div className="overflow-hidden rounded-theme-lg border border-theme">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-theme bg-surface-alt">
                      <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">User</th>
                      <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Role</th>
                      <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Last Login</th>
                      <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-theme">
                      <td className="px-4 py-3 text-sm font-medium text-fg">Haseeb</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-full bg-red-light px-2.5 py-0.5 text-xs font-medium text-red">Admin</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-fg">Today, 09:00 AM</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent-light px-2.5 py-0.5 text-xs font-medium text-accent">Active</span>
                      </td>
                    </tr>
                    <tr className="border-b border-theme">
                      <td className="px-4 py-3 text-sm font-medium text-fg">Sara Malik</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-full bg-orange-light px-2.5 py-0.5 text-xs font-medium text-orange">Manager</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-fg">Today, 08:45 AM</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent-light px-2.5 py-0.5 text-xs font-medium text-accent">Active</span>
                      </td>
                    </tr>
                    <tr className="border-b border-theme">
                      <td className="px-4 py-3 text-sm font-medium text-fg">Ali Raza</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-full bg-blue-light px-2.5 py-0.5 text-xs font-medium text-blue">Cashier</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-fg">Today, 09:15 AM</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent-light px-2.5 py-0.5 text-xs font-medium text-accent">Active</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-sm font-medium text-fg">Fatima Noor</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-full bg-blue-light px-2.5 py-0.5 text-xs font-medium text-blue">Accountant</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-fg">Yesterday</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent-light px-2.5 py-0.5 text-xs font-medium text-accent">Active</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'backup' && (
            <div>
              <h2 className="mb-5 text-lg font-semibold text-fg">Backup</h2>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleCreateBackup}
                  disabled={backing}
                  className="inline-flex items-center gap-2 rounded-theme bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  {backing ? 'Creating...' : 'Create Backup Now'}
                </button>
                <button
                  onClick={handleRestoreBackup}
                  disabled={restoring}
                  className="inline-flex items-center gap-2 rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors disabled:opacity-50"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
                  </svg>
                  {restoring ? 'Restoring...' : 'Restore Backup'}
                </button>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-fg">
                  <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-theme accent-accent" />
                  Automatic daily backup
                </label>
              </div>
              <p className="mt-3 text-xs text-muted">
                {lastBackup
                  ? `Last backup: ${lastBackup}`
                  : 'Last backup: Today, 03:00 AM — 2.4 MB'}
              </p>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div>
              <h2 className="mb-5 text-lg font-semibold text-fg">Appearance</h2>
              <div className="space-y-4">
                <div>
                  <label className="mb-3 block text-xs font-semibold uppercase tracking-wide text-muted">Theme</label>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setTheme('light')}
                      className={cn(
                        'flex flex-col items-center gap-2 rounded-theme-lg border-2 p-5 transition-all',
                        theme === 'light'
                          ? 'border-accent bg-accent-light'
                          : 'border-theme bg-surface hover:border-accent'
                      )}
                    >
                      <svg className="h-8 w-8 text-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                      </svg>
                      <span className="text-sm font-medium text-fg">Light</span>
                    </button>
                    <button
                      onClick={() => setTheme('dark')}
                      className={cn(
                        'flex flex-col items-center gap-2 rounded-theme-lg border-2 p-5 transition-all',
                        theme === 'dark'
                          ? 'border-accent bg-accent-light'
                          : 'border-theme bg-surface hover:border-accent'
                      )}
                    >
                      <svg className="h-8 w-8 text-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                      </svg>
                      <span className="text-sm font-medium text-fg">Dark</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
