import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerCustomerHandlers() {
  ipcMain.handle('customers:getAll', async (_event, params?: { page?: number; limit?: number; search?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = { isActive: true }
      if (params?.search) {
        where.OR = [
          { name: { contains: params.search } },
          { phone: { contains: params.search } },
          { email: { contains: params.search } },
        ]
      }

      const [data, total] = await Promise.all([
        prisma.customer.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { sales: true, payments: true, ledgerEntries: true } },
          },
        }),
        prisma.customer.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('customers:create', async (_event, data: any) => {
    try {
      const prisma = getPrisma()
      const customer = await prisma.customer.create({
        data: {
          name: data.name,
          phone: data.phone || null,
          email: data.email || null,
          address: data.address || null,
          openingBalance: data.openingBalance || 0,
          creditLimit: data.creditLimit || 0,
          notes: data.notes || null,
          isActive: true,
        },
      })
      return { success: true, data: customer }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('customers:update', async (_event, { id, data }: { id: string; data: any }) => {
    try {
      const prisma = getPrisma()
      const customer = await prisma.customer.update({
        where: { id },
        data: {
          name: data.name,
          phone: data.phone,
          email: data.email,
          address: data.address,
          openingBalance: data.openingBalance,
          creditLimit: data.creditLimit,
          notes: data.notes,
          isActive: data.isActive,
        },
      })
      return { success: true, data: customer }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('customers:delete', async (_event, id: string) => {
    try {
      const prisma = getPrisma()
      await prisma.customer.update({
        where: { id },
        data: { isActive: false },
      })
      return { success: true }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('customers:search', async (_event, query: string) => {
    try {
      const prisma = getPrisma()
      const customers = await prisma.customer.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: query } },
            { phone: { contains: query } },
            { email: { contains: query } },
          ],
        },
        take: 20,
      })
      return { success: true, data: customers }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
