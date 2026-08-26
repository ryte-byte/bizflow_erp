import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerSupplierHandlers() {
  ipcMain.handle('suppliers:getAll', async (_event, params?: { page?: number; limit?: number; search?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = { isActive: true }
      if (params?.search) {
        where.OR = [
          { name: { contains: params.search } },
          { companyName: { contains: params.search } },
          { phone: { contains: params.search } },
        ]
      }

      const [data, total] = await Promise.all([
        prisma.supplier.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { products: true, purchases: true, payments: true } },
          },
        }),
        prisma.supplier.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('suppliers:create', async (_event, data: any) => {
    try {
      const prisma = getPrisma()
      const supplier = await prisma.supplier.create({
        data: {
          name: data.name,
          companyName: data.companyName || null,
          phone: data.phone || null,
          email: data.email || null,
          address: data.address || null,
          openingBalance: data.openingBalance || 0,
          notes: data.notes || null,
          isActive: true,
        },
      })
      return { success: true, data: supplier }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('suppliers:update', async (_event, { id, data }: { id: string; data: any }) => {
    try {
      const prisma = getPrisma()
      const supplier = await prisma.supplier.update({
        where: { id },
        data: {
          name: data.name,
          companyName: data.companyName,
          phone: data.phone,
          email: data.email,
          address: data.address,
          openingBalance: data.openingBalance,
          notes: data.notes,
          isActive: data.isActive,
        },
      })
      return { success: true, data: supplier }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('suppliers:delete', async (_event, id: string) => {
    try {
      const prisma = getPrisma()
      await prisma.supplier.update({
        where: { id },
        data: { isActive: false },
      })
      return { success: true }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
