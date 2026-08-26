import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerPaymentHandlers() {
  ipcMain.handle('payments:getAll', async (_event, params?: { page?: number; limit?: number; type?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const [customerPayments, supplierPayments] = await Promise.all([
        prisma.customerPayment.findMany({
          orderBy: { createdAt: 'desc' },
          include: { customer: true },
        }),
        prisma.supplierPayment.findMany({
          orderBy: { createdAt: 'desc' },
          include: { supplier: true, purchase: true },
        }),
      ])

      const allPayments = [
        ...customerPayments.map((p) => ({
          ...p,
          type: 'customer' as const,
          partyName: p.customer?.name || '',
        })),
        ...supplierPayments.map((p) => ({
          ...p,
          type: 'supplier' as const,
          partyName: p.supplier?.name || '',
          customer: undefined,
          supplier: undefined,
        })),
      ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

      const total = allPayments.length
      const paginatedPayments = allPayments.slice(skip, skip + limit)

      return {
        success: true,
        data: {
          data: paginatedPayments,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
