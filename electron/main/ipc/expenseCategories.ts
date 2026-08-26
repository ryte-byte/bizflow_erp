import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerExpenseCategoryHandlers() {
  ipcMain.handle('expenseCategories:getAll', async () => {
    try {
      const prisma = getPrisma()
      const categories = await prisma.expenseCategory.findMany({
        orderBy: { name: 'asc' },
        include: { _count: { select: { expenses: true } } },
      })
      return { success: true, data: categories }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
