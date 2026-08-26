import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  auth: {
    login: (data: { email: string; password: string }) => ipcRenderer.invoke('auth:login', data),
    logout: () => ipcRenderer.invoke('auth:logout'),
    getCurrentUser: () => ipcRenderer.invoke('auth:getCurrentUser'),
    changePassword: (data: { currentPassword: string; newPassword: string }) => ipcRenderer.invoke('auth:changePassword', data),
  },
  dashboard: {
    getStats: (data?: any) => ipcRenderer.invoke('dashboard:getStats', data),
  },
  products: {
    getAll: (params?: any) => ipcRenderer.invoke('products:getAll', params),
    create: (data: any) => ipcRenderer.invoke('products:create', data),
    update: (data: { id: string; data: any }) => ipcRenderer.invoke('products:update', data),
    delete: (id: string) => ipcRenderer.invoke('products:delete', id),
    search: (query: string) => ipcRenderer.invoke('products:search', query),
  },
  categories: {
    getAll: () => ipcRenderer.invoke('categories:getAll'),
    create: (data: any) => ipcRenderer.invoke('categories:create', data),
  },
  brands: {
    getAll: () => ipcRenderer.invoke('brands:getAll'),
    create: (data: any) => ipcRenderer.invoke('brands:create', data),
  },
  inventory: {
    getStock: (params?: any) => ipcRenderer.invoke('inventory:getStock', params),
    adjust: (data: any) => ipcRenderer.invoke('inventory:adjust', data),
    getTransactions: (params?: any) => ipcRenderer.invoke('inventory:getTransactions', params),
  },
  customers: {
    getAll: (params?: any) => ipcRenderer.invoke('customers:getAll', params),
    create: (data: any) => ipcRenderer.invoke('customers:create', data),
    update: (data: { id: string; data: any }) => ipcRenderer.invoke('customers:update', data),
    delete: (id: string) => ipcRenderer.invoke('customers:delete', id),
    search: (query: string) => ipcRenderer.invoke('customers:search', query),
  },
  customerLedger: {
    getEntries: (params?: any) => ipcRenderer.invoke('customerLedger:getEntries', params),
    addEntry: (data: any) => ipcRenderer.invoke('customerLedger:addEntry', data),
    getBalance: (customerId: string) => ipcRenderer.invoke('customerLedger:getBalance', customerId),
  },
  customerPayments: {
    getAll: (params?: any) => ipcRenderer.invoke('customerPayments:getAll', params),
    create: (data: any) => ipcRenderer.invoke('customerPayments:create', data),
  },
  suppliers: {
    getAll: (params?: any) => ipcRenderer.invoke('suppliers:getAll', params),
    create: (data: any) => ipcRenderer.invoke('suppliers:create', data),
    update: (data: { id: string; data: any }) => ipcRenderer.invoke('suppliers:update', data),
    delete: (id: string) => ipcRenderer.invoke('suppliers:delete', id),
  },
  supplierPayments: {
    getAll: (params?: any) => ipcRenderer.invoke('supplierPayments:getAll', params),
    create: (data: any) => ipcRenderer.invoke('supplierPayments:create', data),
  },
  purchases: {
    getAll: (params?: any) => ipcRenderer.invoke('purchases:getAll', params),
    create: (data: any) => ipcRenderer.invoke('purchases:create', data),
    update: (data: { id: string; data: any }) => ipcRenderer.invoke('purchases:update', data),
    delete: (id: string) => ipcRenderer.invoke('purchases:delete', id),
    receive: (id: string) => ipcRenderer.invoke('purchases:receive', id),
  },
  sales: {
    getAll: (params?: any) => ipcRenderer.invoke('sales:getAll', params),
    create: (data: any) => ipcRenderer.invoke('sales:create', data),
    getOne: (id: string) => ipcRenderer.invoke('sales:getOne', id),
  },
  invoices: {
    getAll: (params?: any) => ipcRenderer.invoke('invoices:getAll', params),
    create: (data: any) => ipcRenderer.invoke('invoices:create', data),
    update: (data: { id: string; data: any }) => ipcRenderer.invoke('invoices:update', data),
  },
  expenses: {
    getAll: (params?: any) => ipcRenderer.invoke('expenses:getAll', params),
    create: (data: any) => ipcRenderer.invoke('expenses:create', data),
    delete: (id: string) => ipcRenderer.invoke('expenses:delete', id),
  },
  expenseCategories: {
    getAll: () => ipcRenderer.invoke('expenseCategories:getAll'),
  },
  employees: {
    getAll: (params?: any) => ipcRenderer.invoke('employees:getAll', params),
    create: (data: any) => ipcRenderer.invoke('employees:create', data),
    update: (data: { id: string; data: any }) => ipcRenderer.invoke('employees:update', data),
  },
  attendance: {
    getAll: (params?: any) => ipcRenderer.invoke('attendance:getAll', params),
    create: (data: any) => ipcRenderer.invoke('attendance:create', data),
  },
  branches: {
    getAll: () => ipcRenderer.invoke('branches:getAll'),
    create: (data: any) => ipcRenderer.invoke('branches:create', data),
  },
  payments: {
    getAll: (params?: any) => ipcRenderer.invoke('payments:getAll', params),
  },
  notifications: {
    getAll: () => ipcRenderer.invoke('notifications:getAll'),
    markRead: (id: string) => ipcRenderer.invoke('notifications:markRead', id),
    markAllRead: () => ipcRenderer.invoke('notifications:markAllRead'),
  },
  reports: {
    getSalesReport: (params?: any) => ipcRenderer.invoke('reports:getSalesReport', params),
    getInventoryReport: (params?: any) => ipcRenderer.invoke('reports:getInventoryReport', params),
    getFinancialReport: (params?: any) => ipcRenderer.invoke('reports:getFinancialReport', params),
    getKhataReport: (params?: any) => ipcRenderer.invoke('reports:getKhataReport', params),
  },
  settings: {
    getCompany: () => ipcRenderer.invoke('settings:getCompany'),
    updateCompany: (data: any) => ipcRenderer.invoke('settings:updateCompany', data),
  },
  backup: {
    create: () => ipcRenderer.invoke('backup:create'),
    restore: (filePath: string) => ipcRenderer.invoke('backup:restore', filePath),
  },
  auditLog: {
    getAll: (params?: any) => ipcRenderer.invoke('auditLog:getAll', params),
  },
  search: {
    global: (query: string) => ipcRenderer.invoke('search:global', query),
  },
})
