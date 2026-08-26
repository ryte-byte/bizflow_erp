import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerCategoryHandlers() {
  ipcMain.handle('categories:getAll', async () => {
    try {
      const prisma = getPrisma()
      const categories = await prisma.productCategory.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { products: true } } },
      })
      return { success: true, data: categories }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('categories:create', async (_event, data: { name: string; description?: string }) => {
    try {
      const prisma = getPrisma()
      const category = await prisma.productCategory.create({
        data: {
          name: data.name,
          description: data.description || null,
        },
      })
      return { success: true, data: category }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
