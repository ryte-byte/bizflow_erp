import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerSaleHandlers() {
  ipcMain.handle('sales:getAll', async (_event, params?: { page?: number; limit?: number; customerId?: string; branchId?: string; startDate?: string; endDate?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = { status: 'completed' }
      if (params?.customerId) where.customerId = params.customerId
      if (params?.branchId) where.branchId = params.branchId
      if (params?.startDate || params?.endDate) {
        where.createdAt = {}
        if (params?.startDate) where.createdAt.gte = new Date(params.startDate)
        if (params?.endDate) {
          const end = new Date(params.endDate)
          end.setHours(23, 59, 59, 999)
          where.createdAt.lte = end
        }
      }

      const [data, total] = await Promise.all([
        prisma.sale.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: true,
            branch: true,
            user: { select: { id: true, name: true, email: true } },
            items: { include: { product: true } },
            payments: true,
          },
        }),
        prisma.sale.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('sales:create', async (_event, data: any) => {
    try {
      const prisma = getPrisma()

      const result = await prisma.$transaction(async (tx) => {
        const invoiceNumber = 'INV-' + Date.now().toString(36).toUpperCase()

        const sale = await tx.sale.create({
          data: {
            invoiceNumber,
            subtotal: data.subtotal || 0,
            discount: data.discount || 0,
            taxAmount: data.taxAmount || 0,
            grandTotal: data.grandTotal || 0,
            status: 'completed',
            paymentStatus: data.paymentStatus || 'paid',
            notes: data.notes || null,
            customerId: data.customerId || null,
            branchId: data.branchId,
            userId: data.userId,
          },
        })

        if (data.items && data.items.length > 0) {
          await tx.saleItem.createMany({
            data: data.items.map((item: any) => ({
              saleId: sale.id,
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              discount: item.discount || 0,
              taxRate: item.taxRate || 0,
              taxAmount: item.taxAmount || 0,
              total: item.total,
            })),
          })

          for (const item of data.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: {
                currentStock: {
                  decrement: item.quantity,
                },
              },
            })

            await tx.inventoryTransaction.create({
              data: {
                type: 'sale',
                quantity: item.quantity,
                reference: invoiceNumber,
                note: `Sale ${invoiceNumber}`,
                productId: item.productId,
                branchId: data.branchId,
              },
            })
          }
        }

        if (data.payments && data.payments.length > 0) {
          await tx.salePayment.createMany({
            data: data.payments.map((payment: any) => ({
              saleId: sale.id,
              amount: payment.amount,
              method: payment.method,
              reference: payment.reference || null,
              notes: payment.notes || null,
            })),
          })
        }

        await tx.invoice.create({
          data: {
            invoiceNumber,
            subtotal: data.subtotal || 0,
            discount: data.discount || 0,
            taxAmount: data.taxAmount || 0,
            grandTotal: data.grandTotal || 0,
            amountPaid: data.payments?.reduce((sum: number, p: any) => sum + p.amount, 0) || 0,
            status: data.paymentStatus === 'paid' ? 'paid' : data.paymentStatus === 'partial' ? 'partial' : 'unpaid',
            dueDate: data.dueDate || null,
            notes: data.notes || null,
            customerId: data.customerId || null,
            saleId: sale.id,
            items: {
              create: data.items?.map((item: any) => ({
                description: item.productName || item.description || '',
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                discount: item.discount || 0,
                taxRate: item.taxRate || 0,
                taxAmount: item.taxAmount || 0,
                total: item.total,
                productId: item.productId,
              })) || [],
            },
          },
        })

        if (data.customerId && data.paymentStatus !== 'paid') {
          const lastEntry = await tx.customerLedger.findFirst({
            where: { customerId: data.customerId },
            orderBy: { createdAt: 'desc' },
          })

          const previousBalance = lastEntry?.balance || 0
          const creditAmount = data.grandTotal - (data.payments?.reduce((sum: number, p: any) => sum + p.amount, 0) || 0)

          if (creditAmount > 0) {
            await tx.customerLedger.create({
              data: {
                type: 'credit',
                amount: creditAmount,
                balance: previousBalance + creditAmount,
                description: `Sale ${invoiceNumber} - Credit`,
                reference: invoiceNumber,
                customerId: data.customerId,
              },
            })
          }
        }

        const fullSale = await tx.sale.findUnique({
          where: { id: sale.id },
          include: {
            customer: true,
            branch: true,
            user: { select: { id: true, name: true, email: true } },
            items: { include: { product: true } },
            payments: true,
            invoice: true,
          },
        })

        return fullSale
      })

      return { success: true, data: result }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('sales:getOne', async (_event, id: string) => {
    try {
      const prisma = getPrisma()
      const sale = await prisma.sale.findUnique({
        where: { id },
        include: {
          customer: true,
          branch: true,
          user: { select: { id: true, name: true, email: true } },
          items: { include: { product: true } },
          payments: true,
          invoice: true,
        },
      })
      if (!sale) return { success: false, error: 'Sale not found' }
      return { success: true, data: sale }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
