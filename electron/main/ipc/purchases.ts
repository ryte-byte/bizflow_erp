import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerPurchaseHandlers() {
  ipcMain.handle('purchases:getAll', async (_event, params?: { page?: number; limit?: number; status?: string; supplierId?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.status) where.status = params.status
      if (params?.supplierId) where.supplierId = params.supplierId

      const [data, total] = await Promise.all([
        prisma.purchase.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            supplier: true,
            branch: true,
            items: {
              include: { product: true },
            },
            payments: true,
          },
        }),
        prisma.purchase.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('purchases:create', async (_event, data: any) => {
    try {
      const prisma = getPrisma()

      const poNumber = 'PO-' + Date.now().toString(36).toUpperCase()

      const purchase = await prisma.purchase.create({
        data: {
          poNumber,
          subtotal: data.subtotal || 0,
          discount: data.discount || 0,
          taxAmount: data.taxAmount || 0,
          grandTotal: data.grandTotal || 0,
          status: 'pending',
          paymentStatus: data.paymentStatus || 'unpaid',
          expectedDate: data.expectedDate || null,
          notes: data.notes || null,
          supplierId: data.supplierId || null,
          branchId: data.branchId,
          items: {
            create: data.items?.map((item: any) => ({
              quantity: item.quantity,
              receivedQty: 0,
              unitCost: item.unitCost,
              discount: item.discount || 0,
              taxRate: item.taxRate || 0,
              taxAmount: item.taxAmount || 0,
              total: item.total,
              productId: item.productId,
            })) || [],
          },
        },
        include: {
          supplier: true,
          branch: true,
          items: { include: { product: true } },
        },
      })

      return { success: true, data: purchase }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('purchases:update', async (_event, { id, data }: { id: string; data: any }) => {
    try {
      const prisma = getPrisma()
      const purchase = await prisma.purchase.update({
        where: { id },
        data: {
          subtotal: data.subtotal,
          discount: data.discount,
          taxAmount: data.taxAmount,
          grandTotal: data.grandTotal,
          paymentStatus: data.paymentStatus,
          expectedDate: data.expectedDate,
          notes: data.notes,
          supplierId: data.supplierId,
        },
        include: {
          supplier: true,
          branch: true,
          items: { include: { product: true } },
        },
      })
      return { success: true, data: purchase }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('purchases:delete', async (_event, id: string) => {
    try {
      const prisma = getPrisma()
      await prisma.purchase.update({
        where: { id },
        data: { status: 'cancelled' },
      })
      return { success: true }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('purchases:receive', async (_event, id: string) => {
    try {
      const prisma = getPrisma()

      const result = await prisma.$transaction(async (tx) => {
        const purchase = await tx.purchase.findUnique({
          where: { id },
          include: { items: true },
        })
        if (!purchase) throw new Error('Purchase not found')

        for (const item of purchase.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              currentStock: {
                increment: item.quantity,
              },
            },
          })

          await tx.inventoryTransaction.create({
            data: {
              type: 'purchase',
              quantity: item.quantity,
              reference: purchase.poNumber,
              note: `Purchase order ${purchase.poNumber} received`,
              productId: item.productId,
              branchId: purchase.branchId,
            },
          })

          await tx.purchaseItem.update({
            where: { id: item.id },
            data: { receivedQty: item.quantity },
          })
        }

        const updatedPurchase = await tx.purchase.update({
          where: { id },
          data: {
            status: 'received',
            receivedAt: new Date(),
          },
          include: {
            supplier: true,
            items: { include: { product: true } },
          },
        })

        return updatedPurchase
      })

      return { success: true, data: result }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
