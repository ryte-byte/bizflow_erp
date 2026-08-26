import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerCustomerPaymentHandlers() {
  ipcMain.handle('customerPayments:getAll', async (_event, params?: { customerId?: string; page?: number; limit?: number }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.customerId) where.customerId = params.customerId

      const [data, total] = await Promise.all([
        prisma.customerPayment.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: { customer: true },
        }),
        prisma.customerPayment.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('customerPayments:create', async (_event, data: { customerId: string; amount: number; method: string; reference?: string; notes?: string }) => {
    try {
      const prisma = getPrisma()

      const result = await prisma.$transaction(async (tx) => {
        const payment = await tx.customerPayment.create({
          data: {
            amount: data.amount,
            method: data.method,
            reference: data.reference || null,
            notes: data.notes || null,
            customerId: data.customerId,
          },
          include: { customer: true },
        })

        const lastEntry = await tx.customerLedger.findFirst({
          where: { customerId: data.customerId },
          orderBy: { createdAt: 'desc' },
        })

        const previousBalance = lastEntry?.balance || 0

        await tx.customerLedger.create({
          data: {
            type: 'payment',
            amount: data.amount,
            balance: previousBalance - data.amount,
            description: `Payment received via ${data.method}`,
            reference: data.reference || null,
            customerId: data.customerId,
          },
        })

        return payment
      })

      return { success: true, data: result }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
