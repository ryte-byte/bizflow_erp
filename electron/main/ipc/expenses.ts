import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerExpenseHandlers() {
  ipcMain.handle('expenses:getAll', async (_event, params?: { page?: number; limit?: number; categoryId?: string; branchId?: string; startDate?: string; endDate?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.categoryId) where.categoryId = params.categoryId
      if (params?.branchId) where.branchId = params.branchId
      if (params?.startDate || params?.endDate) {
        where.date = {}
        if (params?.startDate) where.date.gte = new Date(params.startDate)
        if (params?.endDate) {
          const end = new Date(params.endDate)
          end.setHours(23, 59, 59, 999)
          where.date.lte = end
        }
      }

      const [data, total] = await Promise.all([
        prisma.expense.findMany({
          where,
          skip,
          take: limit,
          orderBy: { date: 'desc' },
          include: {
            category: true,
            branch: true,
            user: { select: { id: true, name: true, email: true } },
          },
        }),
        prisma.expense.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('expenses:create', async (_event, data: any) => {
    try {
      const prisma = getPrisma()
      const expense = await prisma.expense.create({
        data: {
          amount: data.amount,
          description: data.description || null,
          date: data.date || new Date(),
          paymentMethod: data.paymentMethod || 'cash',
          receipt: data.receipt || null,
          categoryId: data.categoryId || null,
          branchId: data.branchId,
          userId: data.userId,
        },
        include: {
          category: true,
          branch: true,
          user: { select: { id: true, name: true, email: true } },
        },
      })
      return { success: true, data: expense }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('expenses:delete', async (_event, id: string) => {
    try {
      const prisma = getPrisma()
      await prisma.expense.delete({ where: { id } })
      return { success: true }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
