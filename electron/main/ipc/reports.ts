import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerReportHandlers() {
  ipcMain.handle('reports:getSalesReport', async (_event, params?: { startDate?: string; endDate?: string; branchId?: string }) => {
    try {
      const prisma = getPrisma()
      const where: any = { status: 'completed' }

      if (params?.startDate || params?.endDate) {
        where.createdAt = {}
        if (params?.startDate) where.createdAt.gte = new Date(params.startDate)
        if (params?.endDate) {
          const end = new Date(params.endDate)
          end.setHours(23, 59, 59, 999)
          where.createdAt.lte = end
        }
      }
      if (params?.branchId) where.branchId = params.branchId

      const [sales, salesByDay, topProducts, paymentMethods] = await Promise.all([
        prisma.sale.aggregate({
          where,
          _sum: { grandTotal: true, taxAmount: true, discount: true },
          _count: true,
        }),
        prisma.sale.groupBy({
          by: ['createdAt'],
          where,
          _sum: { grandTotal: true },
          _count: true,
        }),
        prisma.saleItem.groupBy({
          by: ['productId'],
          where: { sale: where },
          _sum: { quantity: true, total: true },
          orderBy: { _sum: { total: 'desc' } },
          take: 10,
        }),
        prisma.salePayment.groupBy({
          by: ['method'],
          where: { sale: where },
          _sum: { amount: true },
          _count: true,
        }),
      ])

      const topProductIds = topProducts.map((p) => p.productId)
      const topProductDetails = await prisma.product.findMany({
        where: { id: { in: topProductIds } },
      })

      const enrichedTopProducts = topProducts.map((tp) => {
        const product = topProductDetails.find((p) => p.id === tp.productId)
        return {
          ...tp,
          product,
        }
      })

      return {
        success: true,
        data: {
          summary: {
            totalSales: sales._sum.grandTotal || 0,
            totalTax: sales._sum.taxAmount || 0,
            totalDiscount: sales._sum.discount || 0,
            totalOrders: sales._count,
          },
          salesByDay,
          topProducts: enrichedTopProducts,
          paymentMethods,
        },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('reports:getInventoryReport', async (_event, params?: { branchId?: string; categoryId?: string }) => {
    try {
      const prisma = getPrisma()
      const where: any = { isActive: true }
      if (params?.branchId) where.branchId = params.branchId
      if (params?.categoryId) where.categoryId = params.categoryId

      const [products, stockByCategory, lowStockProducts, stockValue] = await Promise.all([
        prisma.product.findMany({
          where,
          include: { category: true, brand: true },
          orderBy: { currentStock: 'asc' },
        }),
        prisma.product.groupBy({
          by: ['categoryId'],
          where,
          _sum: { currentStock: true },
          _count: true,
        }),
        prisma.product.findMany({
          where: {
            ...where,
            currentStock: { lte: 10 },
          },
          include: { category: true },
          orderBy: { currentStock: 'asc' },
        }),
        prisma.product.aggregate({
          where,
          _sum: { currentStock: true, purchasePrice: true },
        }),
      ])

      const totalStockValue = (stockValue._sum.currentStock || 0) * (stockValue._sum.purchasePrice || 0)

      const categoryIds = stockByCategory.map((sc) => sc.categoryId).filter(Boolean) as string[]
      const categories = await prisma.productCategory.findMany({
        where: { id: { in: categoryIds } },
      })

      const enrichedStockByCategory = stockByCategory.map((sc) => ({
        ...sc,
        category: categories.find((c) => c.id === sc.categoryId),
      }))

      return {
        success: true,
        data: {
          totalProducts: products.length,
          totalStockValue,
          stockByCategory: enrichedStockByCategory,
          lowStockProducts,
          outOfStockCount: products.filter((p) => p.currentStock <= 0).length,
          lowStockCount: lowStockProducts.length,
        },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('reports:getFinancialReport', async (_event, params?: { startDate?: string; endDate?: string }) => {
    try {
      const prisma = getPrisma()
      const dateFilter: any = {}
      if (params?.startDate || params?.endDate) {
        if (params?.startDate) dateFilter.gte = new Date(params.startDate)
        if (params?.endDate) {
          const end = new Date(params.endDate)
          end.setHours(23, 59, 59, 999)
          dateFilter.lte = end
        }
      }

      const saleWhere = dateFilter.gte || dateFilter.lte ? { createdAt: dateFilter, status: 'completed' } : { status: 'completed' }
      const expenseWhere = dateFilter.gte || dateFilter.lte ? { date: dateFilter } : {}

      const [salesAgg, expensesAgg, purchasesAgg, receivables, payables] = await Promise.all([
        prisma.sale.aggregate({
          where: saleWhere,
          _sum: { grandTotal: true, taxAmount: true },
        }),
        prisma.expense.aggregate({
          where: expenseWhere,
          _sum: { amount: true },
        }),
        prisma.purchase.aggregate({
          where: dateFilter.gte || dateFilter.lte ? { createdAt: dateFilter } : {},
          _sum: { grandTotal: true },
        }),
        prisma.customerLedger.aggregate({
          where: { type: 'credit' },
          _sum: { amount: true },
        }),
        prisma.supplierPayment.aggregate({
          _sum: { amount: true },
        }),
      ])

      const totalRevenue = salesAgg._sum.grandTotal || 0
      const totalExpenses = expensesAgg._sum.amount || 0
      const totalPurchases = purchasesAgg._sum.grandTotal || 0
      const totalReceivables = receivables._sum.amount || 0
      const totalPayables = (totalPurchases) - (payables._sum.amount || 0)
      const netProfit = totalRevenue - totalExpenses - totalPurchases

      return {
        success: true,
        data: {
          totalRevenue,
          totalExpenses,
          totalPurchases,
          netProfit,
          totalReceivables,
          totalPayables,
          taxCollected: salesAgg._sum.taxAmount || 0,
        },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('reports:getKhataReport', async (_event, params?: { customerId?: string }) => {
    try {
      const prisma = getPrisma()
      const where: any = {}
      if (params?.customerId) where.id = params.customerId

      const customers = await prisma.customer.findMany({
        where: { ...where, isActive: true },
        include: {
          ledgerEntries: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          sales: {
            where: { status: 'completed' },
            select: { grandTotal: true, createdAt: true },
          },
          payments: {
            select: { amount: true, createdAt: true },
          },
        },
      })

      const khataData = customers.map((customer) => {
        const currentBalance = customer.ledgerEntries[0]?.balance || 0
        const totalSales = customer.sales.reduce((sum, s) => sum + s.grandTotal, 0)
        const totalPayments = customer.payments.reduce((sum, p) => sum + p.amount, 0)

        return {
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          currentBalance,
          totalSales,
          totalPayments,
          openingBalance: customer.openingBalance,
        }
      })

      return { success: true, data: khataData }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
