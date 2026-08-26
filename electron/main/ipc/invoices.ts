import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerInvoiceHandlers() {
  ipcMain.handle('invoices:getAll', async (_event, params?: { page?: number; limit?: number; status?: string; customerId?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.status) where.status = params.status
      if (params?.customerId) where.customerId = params.customerId

      const [data, total] = await Promise.all([
        prisma.invoice.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: true,
            sale: true,
            items: { include: { product: true } },
            payments: true,
          },
        }),
        prisma.invoice.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('invoices:create', async (_event, data: any) => {
    try {
      const prisma = getPrisma()
      const invoiceNumber = 'INV-' + Date.now().toString(36).toUpperCase()

      const invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          subtotal: data.subtotal || 0,
          discount: data.discount || 0,
          taxAmount: data.taxAmount || 0,
          grandTotal: data.grandTotal || 0,
          amountPaid: data.amountPaid || 0,
          status: data.status || 'draft',
          dueDate: data.dueDate || null,
          notes: data.notes || null,
          customerId: data.customerId || null,
          saleId: data.saleId || null,
          items: {
            create: data.items?.map((item: any) => ({
              description: item.description || '',
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              discount: item.discount || 0,
              taxRate: item.taxRate || 0,
              taxAmount: item.taxAmount || 0,
              total: item.total,
              productId: item.productId || null,
            })) || [],
          },
        },
        include: {
          customer: true,
          items: { include: { product: true } },
          payments: true,
        },
      })

      return { success: true, data: invoice }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('invoices:update', async (_event, { id, data }: { id: string; data: any }) => {
    try {
      const prisma = getPrisma()
      const invoice = await prisma.invoice.update({
        where: { id },
        data: {
          subtotal: data.subtotal,
          discount: data.discount,
          taxAmount: data.taxAmount,
          grandTotal: data.grandTotal,
          amountPaid: data.amountPaid,
          status: data.status,
          dueDate: data.dueDate,
          notes: data.notes,
        },
        include: {
          customer: true,
          items: { include: { product: true } },
          payments: true,
        },
      })
      return { success: true, data: invoice }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
