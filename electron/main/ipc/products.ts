import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerProductHandlers() {
  ipcMain.handle('products:getAll', async (_event, params?: { page?: number; limit?: number; search?: string; categoryId?: string; brandId?: string; branchId?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = { isActive: true }
      if (params?.search) {
        where.OR = [
          { name: { contains: params.search } },
          { sku: { contains: params.search } },
          { barcode: { contains: params.search } },
        ]
      }
      if (params?.categoryId) where.categoryId = params.categoryId
      if (params?.brandId) where.brandId = params.brandId
      if (params?.branchId) where.branchId = params.branchId

      const [data, total] = await Promise.all([
        prisma.product.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            category: true,
            brand: true,
            branch: true,
            supplier: true,
          },
        }),
        prisma.product.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('products:create', async (_event, data: any) => {
    try {
      const prisma = getPrisma()
      const product = await prisma.product.create({
        data: {
          name: data.name,
          sku: data.sku,
          barcode: data.barcode || null,
          unit: data.unit || 'piece',
          purchasePrice: data.purchasePrice || 0,
          sellingPrice: data.sellingPrice || 0,
          wholesalePrice: data.wholesalePrice || 0,
          taxRate: data.taxRate || 0,
          openingStock: data.openingStock || 0,
          currentStock: data.currentStock || data.openingStock || 0,
          minimumStock: data.minimumStock || 10,
          description: data.description || null,
          image: data.image || null,
          isActive: true,
          categoryId: data.categoryId || null,
          brandId: data.brandId || null,
          branchId: data.branchId,
          supplierId: data.supplierId || null,
        },
        include: {
          category: true,
          brand: true,
          branch: true,
          supplier: true,
        },
      })
      return { success: true, data: product }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('products:update', async (_event, { id, data }: { id: string; data: any }) => {
    try {
      const prisma = getPrisma()
      const product = await prisma.product.update({
        where: { id },
        data: {
          name: data.name,
          sku: data.sku,
          barcode: data.barcode,
          unit: data.unit,
          purchasePrice: data.purchasePrice,
          sellingPrice: data.sellingPrice,
          wholesalePrice: data.wholesalePrice,
          taxRate: data.taxRate,
          minimumStock: data.minimumStock,
          description: data.description,
          image: data.image,
          isActive: data.isActive,
          categoryId: data.categoryId,
          brandId: data.brandId,
          supplierId: data.supplierId,
        },
        include: {
          category: true,
          brand: true,
          branch: true,
          supplier: true,
        },
      })
      return { success: true, data: product }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('products:delete', async (_event, id: string) => {
    try {
      const prisma = getPrisma()
      await prisma.product.update({
        where: { id },
        data: { isActive: false, isArchived: true },
      })
      return { success: true }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('products:search', async (_event, query: string) => {
    try {
      const prisma = getPrisma()
      const products = await prisma.product.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: query } },
            { sku: { contains: query } },
            { barcode: { contains: query } },
          ],
        },
        take: 20,
        include: {
          category: true,
          brand: true,
        },
      })
      return { success: true, data: products }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
