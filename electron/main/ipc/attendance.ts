import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerAttendanceHandlers() {
  ipcMain.handle('attendance:getAll', async (_event, params?: { employeeId?: string; startDate?: string; endDate?: string; page?: number; limit?: number }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.employeeId) where.employeeId = params.employeeId
      if (params?.startDate || params?.endDate) {
        where.date = {}
        if (params?.startDate) where.date.gte = new Date(params.startDate)
        if (params?.endDate) {
          const end = new Date(params.endDate)
          end.setHours(23, 59, 59, 999)
          where.date.lte = end
        }
      }

      const [data, total] = await Promise.all([
        prisma.attendance.findMany({
          where,
          skip,
          take: limit,
          orderBy: { date: 'desc' },
          include: {
            employee: true,
            user: { select: { id: true, name: true } },
          },
        }),
        prisma.attendance.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('attendance:create', async (_event, data: { employeeId: string; date?: string; status: string; checkIn?: string; checkOut?: string; notes?: string; userId?: string }) => {
    try {
      const prisma = getPrisma()
      const attendance = await prisma.attendance.create({
        data: {
          date: data.date ? new Date(data.date) : new Date(),
          status: data.status,
          checkIn: data.checkIn ? new Date(data.checkIn) : null,
          checkOut: data.checkOut ? new Date(data.checkOut) : null,
          notes: data.notes || null,
          employeeId: data.employeeId,
          userId: data.userId || null,
        },
        include: {
          employee: true,
          user: { select: { id: true, name: true } },
        },
      })
      return { success: true, data: attendance }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
