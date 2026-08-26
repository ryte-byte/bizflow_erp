declare global {
  interface Window {
    electronAPI: {
      auth: {
        login: (data: { email: string; password: string }) => Promise<any>;
        logout: () => Promise<any>;
        getCurrentUser: () => Promise<any>;
        changePassword: (data: any) => Promise<any>;
      };
      dashboard: {
        getStats: (data?: any) => Promise<any>;
      };
      products: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
        update: (data: any) => Promise<any>;
        delete: (data: any) => Promise<any>;
        search: (data: any) => Promise<any>;
      };
      categories: {
        getAll: () => Promise<any>;
        create: (data: any) => Promise<any>;
      };
      brands: {
        getAll: () => Promise<any>;
        create: (data: any) => Promise<any>;
      };
      inventory: {
        getStock: (data?: any) => Promise<any>;
        adjust: (data: any) => Promise<any>;
        getTransactions: (data?: any) => Promise<any>;
      };
      customers: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
        update: (data: any) => Promise<any>;
        delete: (data: any) => Promise<any>;
        search: (data: any) => Promise<any>;
      };
      customerLedger: {
        getEntries: (data: any) => Promise<any>;
        addEntry: (data: any) => Promise<any>;
        getBalance: (data: any) => Promise<any>;
      };
      customerPayments: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
      };
      suppliers: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
        update: (data: any) => Promise<any>;
        delete: (data: any) => Promise<any>;
      };
      supplierPayments: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
      };
      purchases: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
        update: (data: any) => Promise<any>;
        delete: (data: any) => Promise<any>;
      };
      sales: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
        getOne: (data: any) => Promise<any>;
      };
      invoices: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
        update: (data: any) => Promise<any>;
      };
      expenses: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
        delete: (data: any) => Promise<any>;
      };
      expenseCategories: {
        getAll: () => Promise<any>;
      };
      employees: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
        update: (data: any) => Promise<any>;
      };
      attendance: {
        getAll: (data?: any) => Promise<any>;
        create: (data: any) => Promise<any>;
      };
      branches: {
        getAll: () => Promise<any>;
        create: (data: any) => Promise<any>;
      };
      payments: {
        getAll: (data?: any) => Promise<any>;
      };
      notifications: {
        getAll: () => Promise<any>;
        markRead: (data: any) => Promise<any>;
        markAllRead: () => Promise<any>;
      };
      reports: {
        getSalesReport: (data?: any) => Promise<any>;
        getInventoryReport: (data?: any) => Promise<any>;
        getFinancialReport: (data?: any) => Promise<any>;
        getKhataReport: (data?: any) => Promise<any>;
      };
      settings: {
        getCompany: () => Promise<any>;
        updateCompany: (data: any) => Promise<any>;
      };
      backup: {
        create: () => Promise<any>;
        restore: (data: any) => Promise<any>;
      };
      auditLog: {
        getAll: (data?: any) => Promise<any>;
      };
      search: {
        global: (data: any) => Promise<any>;
      };
    };
  }
}

export {};
