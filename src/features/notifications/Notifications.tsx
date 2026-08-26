import { useState, useEffect } from 'react'
import { notificationsApi } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { Notification } from '@/types'

function timeAgo(dateStr: string): string {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffHr = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHr / 24)

  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin} min ago`
  if (diffHr < 24) return `${diffHr} hour${diffHr > 1 ? 's' : ''} ago`
  if (diffDay === 1) return 'Yesterday'
  if (diffDay < 7) return `${diffDay} days ago`
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

const dotColors: Record<string, string> = {
  error: 'bg-red',
  warning: 'bg-orange',
  success: 'bg-accent',
  info: 'bg-blue',
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadNotifications()
  }, [])

  async function loadNotifications() {
    setLoading(true)
    try {
      const res = await notificationsApi.getAll()
      if (res.success) setNotifications(res.data)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationsApi.markAllRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch {
      // silent
    }
  }

  async function handleMarkRead(id: number) {
    try {
      await notificationsApi.markRead({ id })
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    } catch {
      // silent
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-fg">Notifications</h1>
        <button
          onClick={handleMarkAllRead}
          className="rounded-theme border border-theme bg-surface px-4 py-2 text-sm font-medium text-fg hover:bg-surface-alt transition-colors"
        >
          Mark All Read
        </button>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-theme-lg border border-theme bg-surface p-12 text-center shadow-theme">
          <div className="mb-3 text-4xl">🔔</div>
          <h3 className="text-lg font-semibold text-fg">No notifications</h3>
          <p className="mt-1 text-sm text-muted">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notif) => (
            <button
              key={notif.id}
              onClick={() => !notif.isRead && handleMarkRead(notif.id)}
              className={cn(
                'flex w-full items-start gap-3 rounded-theme border bg-surface p-4 text-left transition-colors hover:bg-surface-alt',
                notif.isRead ? 'border-theme' : 'border-accent/30 bg-accent-light/30'
              )}
            >
              <span className={cn('mt-1 h-2 w-2 flex-shrink-0 rounded-full', dotColors[notif.type] || 'bg-blue')} />
              <div className="flex-1 min-w-0">
                <div className="text-sm text-fg">{notif.message}</div>
              </div>
              <div className="flex-shrink-0 text-xs text-muted whitespace-nowrap">
                {timeAgo(notif.createdAt)}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
