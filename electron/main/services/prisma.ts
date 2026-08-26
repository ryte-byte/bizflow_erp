import { PrismaClient } from '@prisma/client'
import path from 'path'
import { app } from 'electron'

let prisma: PrismaClient | null = null

export function getPrisma(): PrismaClient {
  if (!prisma) {
    const isDev = !app.isPackaged
    let dbPath: string
    if (isDev) {
      dbPath = path.join(process.cwd(), 'prisma', 'dev.db')
    } else {
      dbPath = path.join(app.getPath('userData'), 'bizflow.db')
    }
    process.env.DATABASE_URL = `file:${dbPath}`
    prisma = new PrismaClient({
      datasources: { db: { url: `file:${dbPath}` } },
    })
  }
  return prisma
}
