import { ipcMain, dialog, BrowserWindow } from 'electron'
import fs from 'fs'
import path from 'path'
import { app } from 'electron'

export function registerBackupHandlers() {
  ipcMain.handle('backup:create', async () => {
    try {
      const isDev = !app.isPackaged
      let dbPath: string
      if (isDev) {
        dbPath = path.join(process.cwd(), 'prisma', 'dev.db')
      } else {
        dbPath = path.join(app.getPath('userData'), 'bizflow.db')
      }

      const win = BrowserWindow.getFocusedWindow()
      const result = await dialog.showSaveDialog(win!, {
        title: 'Save Backup',
        defaultPath: `bizflow-backup-${new Date().toISOString().split('T')[0]}.db`,
        filters: [{ name: 'Database Files', extensions: ['db'] }],
      })

      if (result.canceled || !result.filePath) {
        return { success: false, error: 'Backup cancelled' }
      }

      fs.copyFileSync(dbPath, result.filePath)
      return { success: true, data: { path: result.filePath } }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  ipcMain.handle('backup:restore', async (_event, filePath?: string) => {
    try {
      let restorePath = filePath

      if (!restorePath) {
        const win = BrowserWindow.getFocusedWindow()
        const result = await dialog.showOpenDialog(win!, {
          title: 'Select Backup File',
          filters: [{ name: 'Database Files', extensions: ['db'] }],
          properties: ['openFile'],
        })

        if (result.canceled || result.filePaths.length === 0) {
          return { success: false, error: 'Restore cancelled' }
        }
        restorePath = result.filePaths[0]
      }

      if (!fs.existsSync(restorePath)) {
        return { success: false, error: 'Backup file not found' }
      }

      const isDev = !app.isPackaged
      let dbPath: string
      if (isDev) {
        dbPath = path.join(process.cwd(), 'prisma', 'dev.db')
      } else {
        dbPath = path.join(app.getPath('userData'), 'bizflow.db')
      }

      fs.copyFileSync(restorePath, dbPath)
      return { success: true, data: { message: 'Database restored successfully. Please restart the application.' } }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })
}
