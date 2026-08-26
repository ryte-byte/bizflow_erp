import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerAuditLogHandlers() {
  ipcMain.handle('auditLog:getAll', async (_event, params?: { page?: number; limit?: number; entity?: string; userId?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.entity) where.entity = params.entity
      if (params?.userId) where.userId = params.userId

      const [data, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        }),
        prisma.auditLog.count({ where }),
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
