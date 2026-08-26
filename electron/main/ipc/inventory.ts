import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerInventoryHandlers() {
  ipcMain.handle('inventory:getStock', async (_event, params?: { branchId?: string; search?: string }) => {
    try {
      const prisma = getPrisma()
      const where: any = { isActive: true }
      if (params?.branchId) where.branchId = params.branchId
      if (params?.search) {
        where.OR = [
          { name: { contains: params.search } },
          { sku: { contains: params.search } },
        ]
      }

      const products = await prisma.product.findMany({
        where,
        orderBy: { name: 'asc' },
        include: {
          category: true,
          brand: true,
          branch: true,
        },
      })

      const stockData = products.map((p) => ({
        ...p,
        stockStatus: p.currentStock <= 0 ? 'out_of_stock' : p.currentStock <= p.minimumStock ? 'low' : 'in_stock',
      }))

      return { success: true, data: stockData }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('inventory:adjust', async (_event, data: { productId: string; branchId: string; type: string; quantity: number; reference?: string; note?: string }) => {
    try {
      const prisma = getPrisma()

      const result = await prisma.$transaction(async (tx) => {
        const product = await tx.product.findUnique({ where: { id: data.productId } })
        if (!product) throw new Error('Product not found')

        let newStock = product.currentStock
        if (data.type === 'stock_in' || data.type === 'return') {
          newStock += data.quantity
        } else if (data.type === 'stock_out' || data.type === 'adjustment') {
          newStock -= data.quantity
        } else if (data.type === 'transfer') {
          newStock -= data.quantity
        }

        await tx.product.update({
          where: { id: data.productId },
          data: { currentStock: newStock },
        })

        const transaction = await tx.inventoryTransaction.create({
          data: {
            type: data.type,
            quantity: data.quantity,
            reference: data.reference || null,
            note: data.note || null,
            productId: data.productId,
            branchId: data.branchId,
          },
        })

        return { transaction, newStock }
      })

      return { success: true, data: result }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('inventory:getTransactions', async (_event, params?: { productId?: string; branchId?: string; type?: string; page?: number; limit?: number }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.productId) where.productId = params.productId
      if (params?.branchId) where.branchId = params.branchId
      if (params?.type) where.type = params.type

      const [data, total] = await Promise.all([
        prisma.inventoryTransaction.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            product: true,
            branch: true,
          },
        }),
        prisma.inventoryTransaction.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
