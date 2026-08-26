import { ipcMain } from 'electron'
import bcrypt from 'bcryptjs'
import { getPrisma } from '../services/prisma'

let currentUser: any = null

export function getCurrentUser() {
  return currentUser
}

export function registerAuthHandlers() {
  ipcMain.handle('auth:login', async (_event, { email, password }: { email: string; password: string }) => {
    try {
      const prisma = getPrisma()
      const user = await prisma.user.findUnique({
        where: { email },
        include: { role: true },
      })
      if (!user) return { success: false, error: 'Invalid credentials' }
      const valid = await bcrypt.compare(password, user.passwordHash)
      if (!valid) return { success: false, error: 'Invalid credentials' }
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      })
      currentUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name,
        branchId: user.branchId,
      }
      return { success: true, data: { user: currentUser, token: 'session-' + user.id } }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('auth:logout', async () => {
    currentUser = null
    return { success: true }
  })

  ipcMain.handle('auth:getCurrentUser', async () => {
    return { success: true, data: currentUser }
  })

  ipcMain.handle('auth:changePassword', async (_event, { currentPassword, newPassword }: { currentPassword: string; newPassword: string }) => {
    try {
      if (!currentUser) return { success: false, error: 'Not authenticated' }
      const prisma = getPrisma()
      const user = await prisma.user.findUnique({ where: { id: currentUser.id } })
      if (!user) return { success: false, error: 'User not found' }
      const valid = await bcrypt.compare(currentPassword, user.passwordHash)
      if (!valid) return { success: false, error: 'Current password is incorrect' }
      const hashedPassword = await bcrypt.hash(newPassword, 10)
      await prisma.user.update({
        where: { id: currentUser.id },
        data: { passwordHash: hashedPassword },
      })
      return { success: true }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
