import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerCustomerLedgerHandlers() {
  ipcMain.handle('customerLedger:getEntries', async (_event, params?: { customerId: string; page?: number; limit?: number }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.customerId) where.customerId = params.customerId

      const [data, total] = await Promise.all([
        prisma.customerLedger.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: { customer: true },
        }),
        prisma.customerLedger.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('customerLedger:addEntry', async (_event, data: { customerId: string; type: string; amount: number; description?: string; reference?: string }) => {
    try {
      const prisma = getPrisma()

      const result = await prisma.$transaction(async (tx) => {
        const lastEntry = await tx.customerLedger.findFirst({
          where: { customerId: data.customerId },
          orderBy: { createdAt: 'desc' },
        })

        const previousBalance = lastEntry?.balance || 0
        let newBalance = previousBalance

        if (data.type === 'credit') {
          newBalance = previousBalance + data.amount
        } else if (data.type === 'payment') {
          newBalance = previousBalance - data.amount
        } else if (data.type === 'adjustment') {
          newBalance = previousBalance + data.amount
        }

        const entry = await tx.customerLedger.create({
          data: {
            type: data.type,
            amount: data.amount,
            balance: newBalance,
            description: data.description || null,
            reference: data.reference || null,
            customerId: data.customerId,
          },
          include: { customer: true },
        })

        return entry
      })

      return { success: true, data: result }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('customerLedger:getBalance', async (_event, customerId: string) => {
    try {
      const prisma = getPrisma()
      const lastEntry = await prisma.customerLedger.findFirst({
        where: { customerId },
        orderBy: { createdAt: 'desc' },
      })

      const totalCredits = await prisma.customerLedger.aggregate({
        where: { customerId, type: 'credit' },
        _sum: { amount: true },
      })

      const totalPayments = await prisma.customerLedger.aggregate({
        where: { customerId, type: 'payment' },
        _sum: { amount: true },
      })

      return {
        success: true,
        data: {
          balance: lastEntry?.balance || 0,
          totalCredits: totalCredits._sum.amount || 0,
          totalPayments: totalPayments._sum.amount || 0,
        },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
