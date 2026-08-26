import { ipcMain } from 'electron'
import { getPrisma } from '../services/prisma'

export function registerSettingsHandlers() {
  ipcMain.handle('settings:getCompany', async () => {
    try {
      const prisma = getPrisma()
      let company = await prisma.company.findFirst()
      if (!company) {
        company = await prisma.company.create({
          data: {
            name: 'BizFlow ERP',
            currency: 'PKR',
            taxRate: 17,
          },
        })
      }
      return { success: true, data: company }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('settings:updateCompany', async (_event, data: any) => {
    try {
      const prisma = getPrisma()
      let company = await prisma.company.findFirst()
      if (!company) {
        company = await prisma.company.create({
          data: {
            name: data.name || 'BizFlow ERP',
            phone: data.phone || null,
            email: data.email || null,
            address: data.address || null,
            taxNumber: data.taxNumber || null,
            currency: data.currency || 'PKR',
            taxRate: data.taxRate || 17,
            logo: data.logo || null,
          },
        })
      } else {
        company = await prisma.company.update({
          where: { id: company.id },
          data: {
            name: data.name,
            phone: data.phone,
            email: data.email,
            address: data.address,
            taxNumber: data.taxNumber,
            currency: data.currency,
            taxRate: data.taxRate,
            logo: data.logo,
          },
        })
      }
      return { success: true, data: company }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
