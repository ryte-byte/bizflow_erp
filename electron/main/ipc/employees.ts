import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerEmployeeHandlers() {
  ipcMain.handle('employees:getAll', async (_event, params?: { page?: number; limit?: number; branchId?: string; search?: string }) => {
    try {
      const prisma = getPrisma()
      const page = params?.page || 1
      const limit = params?.limit || 20
      const skip = (page - 1) * limit

      const where: any = {}
      if (params?.branchId) where.branchId = params.branchId
      if (params?.search) {
        where.OR = [
          { name: { contains: params.search } },
          { phone: { contains: params.search } },
          { email: { contains: params.search } },
        ]
      }

      const [data, total] = await Promise.all([
        prisma.employee.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            branch: true,
            _count: { select: { attendance: true } },
          },
        }),
        prisma.employee.count({ where }),
      ])

      return {
        success: true,
        data: { data, total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('employees:create', async (_event, data: any) => {
    try {
      const prisma = getPrisma()
      const employee = await prisma.employee.create({
        data: {
          name: data.name,
          phone: data.phone || null,
          email: data.email || null,
          address: data.address || null,
          cnic: data.cnic || null,
          salary: data.salary || 0,
          joiningDate: data.joiningDate || new Date(),
          status: 'active',
          branchId: data.branchId,
          userId: data.userId || null,
        },
        include: { branch: true },
      })
      return { success: true, data: employee }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('employees:update', async (_event, { id, data }: { id: string; data: any }) => {
    try {
      const prisma = getPrisma()
      const employee = await prisma.employee.update({
        where: { id },
        data: {
          name: data.name,
          phone: data.phone,
          email: data.email,
          address: data.address,
          cnic: data.cnic,
          salary: data.salary,
          status: data.status,
        },
        include: { branch: true },
      })
      return { success: true, data: employee }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
