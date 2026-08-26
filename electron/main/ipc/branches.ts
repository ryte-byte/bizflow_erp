import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerBranchHandlers() {
  ipcMain.handle('branches:getAll', async () => {
    try {
      const prisma = getPrisma()
      const branches = await prisma.branch.findMany({
        orderBy: { name: 'asc' },
        include: {
          company: true,
          _count: {
            select: {
              users: true,
              products: true,
              sales: true,
              purchases: true,
              employees: true,
            },
          },
        },
      })
      return { success: true, data: branches }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('branches:create', async (_event, data: { name: string; address?: string; phone?: string; companyId: string }) => {
    try {
      const prisma = getPrisma()
      const branch = await prisma.branch.create({
        data: {
          name: data.name,
          address: data.address || null,
          phone: data.phone || null,
          isActive: true,
          companyId: data.companyId,
        },
        include: { company: true },
      })
      return { success: true, data: branch }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
