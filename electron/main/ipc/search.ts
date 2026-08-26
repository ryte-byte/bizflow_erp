import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerSearchHandlers() {
  ipcMain.handle('search:global', async (_event, query: string) => {
    try {
      const prisma = getPrisma()

      const [customers, products, suppliers] = await Promise.all([
        prisma.customer.findMany({
          where: {
            isActive: true,
            OR: [
              { name: { contains: query } },
              { phone: { contains: query } },
              { email: { contains: query } },
            ],
          },
          take: 10,
        }),
        prisma.product.findMany({
          where: {
            isActive: true,
            OR: [
              { name: { contains: query } },
              { sku: { contains: query } },
              { barcode: { contains: query } },
            ],
          },
          take: 10,
          include: { category: true, brand: true },
        }),
        prisma.supplier.findMany({
          where: {
            isActive: true,
            OR: [
              { name: { contains: query } },
              { companyName: { contains: query } },
              { phone: { contains: query } },
            ],
          },
          take: 10,
        }),
      ])

      return {
        success: true,
        data: {
          customers: customers.map((c) => ({ ...c, type: 'customer' as const })),
          products: products.map((p) => ({ ...p, type: 'product' as const })),
          suppliers: suppliers.map((s) => ({ ...s, type: 'supplier' as const })),
        },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
