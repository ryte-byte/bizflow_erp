import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerBrandHandlers() {
  ipcMain.handle('brands:getAll', async () => {
    try {
      const prisma = getPrisma()
      const brands = await prisma.brand.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { products: true } } },
      })
      return { success: true, data: brands }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('brands:create', async (_event, data: { name: string; description?: string }) => {
    try {
      const prisma = getPrisma()
      const brand = await prisma.brand.create({
        data: {
          name: data.name,
          description: data.description || null,
        },
      })
      return { success: true, data: brand }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
