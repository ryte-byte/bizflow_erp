import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerDashboardHandlers() {
  ipcMain.handle('dashboard:getStats', async () => {
    try {
      const prisma = getPrisma()
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)

      const [todaySalesResult, todayProfitResult, receivablesResult, payablesResult, lowStockCount, todayExpensesResult, recentSales, bestSellingProducts] = await Promise.all([
        prisma.sale.aggregate({
          where: {
            createdAt: { gte: today, lt: tomorrow },
            status: 'completed',
          },
          _sum: { grandTotal: true },
        }),
        prisma.saleItem.findMany({
          where: {
            sale: {
              createdAt: { gte: today, lt: tomorrow },
              status: 'completed',
            },
          },
          select: {
            total: true,
            product: { select: { purchasePrice: true } },
            quantity: true,
          },
        }),
        prisma.customerLedger.aggregate({
          where: { type: 'credit' },
          _sum: { amount: true },
        }),
        prisma.supplierPayment.aggregate({
          _sum: { amount: true },
        }),
        prisma.product.count({
          where: {
            isActive: true,
            currentStock: { lte: 10 },
          },
        }),
        prisma.expense.aggregate({
          where: {
            date: { gte: today, lt: tomorrow },
          },
          _sum: { amount: true },
        }),
        prisma.sale.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: { customer: true },
        }),
        prisma.saleItem.groupBy({
          by: ['productId'],
          _sum: { quantity: true },
          orderBy: { _sum: { quantity: 'desc' } },
          take: 5,
        }),
      ])

      const todaySales = todaySalesResult._sum.grandTotal || 0

      let todayProfit = 0
      for (const item of todayProfitResult) {
        const cost = item.product.purchasePrice * item.quantity
        todayProfit += item.total - cost
      }

      const totalCredits = receivablesResult._sum.amount || 0
      const totalPayments = await prisma.customerPayment.aggregate({ _sum: { amount: true } })
      const receivables = totalCredits - (totalPayments._sum.amount || 0)

      const totalSupplierPayments = payablesResult._sum.amount || 0
      const totalPurchases = await prisma.purchase.aggregate({ _sum: { grandTotal: true } })
      const payables = (totalPurchases._sum.grandTotal || 0) - totalSupplierPayments

      const todayExpenses = todayExpensesResult._sum.amount || 0

      const bestSellingProductIds = bestSellingProducts.map((p) => p.productId)
      const bestSellingProductDetails = await prisma.product.findMany({
        where: { id: { in: bestSellingProductIds } },
      })

      const bestSelling = bestSellingProducts.map((bs) => {
        const product = bestSellingProductDetails.find((p) => p.id === bs.productId)
        return {
          ...product,
          totalSold: bs._sum.quantity,
        }
      })

      const lowStockProducts = await prisma.product.findMany({
        where: {
          isActive: true,
          currentStock: { lte: 10 },
        },
        take: 10,
      })

      return {
        success: true,
        data: {
          todaySales,
          todayProfit,
          receivables,
          payables,
          lowStock: lowStockCount,
          lowStockProducts,
          todayExpenses,
          recentSales,
          bestSellingProducts: bestSelling,
        },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
