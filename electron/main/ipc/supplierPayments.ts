import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerSupplierPaymentHandlers() {
  ipcMain.handle('supplierPayments:getAll', async (_event, params?: { supplierId?: string; page?: number; limit?: number }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.supplierId) where.supplierId = params.supplierId

      const [data, total] = await Promise.all([
        prisma.supplierPayment.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: { supplier: true, purchase: true },
        }),
        prisma.supplierPayment.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('supplierPayments:create', async (_event, data: { supplierId?: string; purchaseId?: string; amount: number; method: string; reference?: string; notes?: string }) => {
    try {
      const prisma = getPrisma()
      const payment = await prisma.supplierPayment.create({
        data: {
          amount: data.amount,
          method: data.method,
          reference: data.reference || null,
          notes: data.notes || null,
          supplierId: data.supplierId || null,
          purchaseId: data.purchaseId || null,
        },
        include: { supplier: true, purchase: true },
      })
      return { success: true, data: payment }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
