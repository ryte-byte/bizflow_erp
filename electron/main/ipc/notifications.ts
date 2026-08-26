import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerNotificationHandlers() {
  ipcMain.handle('notifications:getAll', async () => {
    try {
      const prisma = getPrisma()
      const notifications = await prisma.notification.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      })
      return { success: true, data: notifications }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('notifications:markRead', async (_event, id: string) => {
    try {
      const prisma = getPrisma()
      const notification = await prisma.notification.update({
        where: { id },
        data: { isRead: true },
      })
      return { success: true, data: notification }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('notifications:markAllRead', async () => {
    try {
      const prisma = getPrisma()
      await prisma.notification.updateMany({
        where: { isRead: false },
        data: { isRead: true },
      })
      return { success: true }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
