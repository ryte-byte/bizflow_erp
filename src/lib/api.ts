import type {
  ApiResponse,
  PaginatedResponse,
  User,
  Product,
  Customer,
  Supplier,
  Sale,
  Purchase,
  Invoice,
  Expense,
  Employee,
  Attendance,
  CustomerLedger,
  CustomerPayment,
  SupplierPayment,
  InventoryTransaction,
  Notification,
  AuditLog,
  DashboardStats,
  ProductCategory,
  Brand,
  ExpenseCategory,
  Branch,
  Company,
} from '@/types';

class ApiError extends Error {
  constructor(
    message: string,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function invoke<T>(channel: string, ...args: unknown[]): Promise<T> {
  try {
    const api = (window as any).electronAPI;
    const keys = channel.split('.');
    let fn = api;
    for (const key of keys) {
      fn = fn[key];
      if (!fn) throw new ApiError(`API channel "${channel}" not found`);
    }
    const result = await fn(...args);
    if (result && result.error) {
      throw new ApiError(result.error, result.code);
    }
    return result as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      err instanceof Error ? err.message : 'Unknown error occurred'
    );
  }
}

// Auth
export const authApi = {
  login: (data: { email: string; password: string }) =>
    invoke<ApiResponse<{ user: User; token: string }>>('auth.login', data),
  logout: () => invoke<ApiResponse<void>>('auth.logout'),
  getCurrentUser: () => invoke<ApiResponse<User>>('auth.getCurrentUser'),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    invoke<ApiResponse<void>>('auth.changePassword', data),
};

// Dashboard
export const dashboardApi = {
  getStats: (params?: { branchId?: number; dateFrom?: string; dateTo?: string }) =>
    invoke<ApiResponse<DashboardStats>>('dashboard.getStats', params),
};

// Products
export const productsApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string; categoryId?: number; brandId?: number }) =>
    invoke<ApiResponse<PaginatedResponse<Product>>>('products.getAll', params),
  create: (data: Partial<Product>) =>
    invoke<ApiResponse<Product>>('products.create', data),
  update: (data: { id: number } & Partial<Product>) =>
    invoke<ApiResponse<Product>>('products.update', data),
  delete: (data: { id: number }) =>
    invoke<ApiResponse<void>>('products.delete', data),
  search: (data: { query: string }) =>
    invoke<ApiResponse<Product[]>>('products.search', data),
};

// Categories
export const categoriesApi = {
  getAll: () => invoke<ApiResponse<ProductCategory[]>>('categories.getAll'),
  create: (data: Partial<ProductCategory>) =>
    invoke<ApiResponse<ProductCategory>>('categories.create', data),
};

// Brands
export const brandsApi = {
  getAll: () => invoke<ApiResponse<Brand[]>>('brands.getAll'),
  create: (data: Partial<Brand>) =>
    invoke<ApiResponse<Brand>>('brands.create', data),
};

// Inventory
export const inventoryApi = {
  getStock: (params?: { productId?: number; lowStock?: boolean }) =>
    invoke<ApiResponse<PaginatedResponse<Product>>>('inventory.getStock', params),
  adjust: (data: { productId: number; quantity: number; type: string; notes?: string }) =>
    invoke<ApiResponse<InventoryTransaction>>('inventory.adjust', data),
  getTransactions: (params?: { productId?: number; page?: number; limit?: number }) =>
    invoke<ApiResponse<PaginatedResponse<InventoryTransaction>>>('inventory.getTransactions', params),
};

// Customers
export const customersApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    invoke<ApiResponse<PaginatedResponse<Customer>>>('customers.getAll', params),
  create: (data: Partial<Customer>) =>
    invoke<ApiResponse<Customer>>('customers.create', data),
  update: (data: { id: number } & Partial<Customer>) =>
    invoke<ApiResponse<Customer>>('customers.update', data),
  delete: (data: { id: number }) =>
    invoke<ApiResponse<void>>('customers.delete', data),
  search: (data: { query: string }) =>
    invoke<ApiResponse<Customer[]>>('customers.search', data),
};

// Customer Ledger
export const customerLedgerApi = {
  getEntries: (data: { customerId: number; page?: number; limit?: number }) =>
    invoke<ApiResponse<PaginatedResponse<CustomerLedger>>>('customerLedger.getEntries', data),
  addEntry: (data: { customerId: number; type: string; description: string; debit?: number; credit?: number }) =>
    invoke<ApiResponse<CustomerLedger>>('customerLedger.addEntry', data),
  getBalance: (data: { customerId: number }) =>
    invoke<ApiResponse<{ balance: number }>>('customerLedger.getBalance', data),
};

// Customer Payments
export const customerPaymentsApi = {
  getAll: (params?: { customerId?: number; page?: number; limit?: number }) =>
    invoke<ApiResponse<PaginatedResponse<CustomerPayment>>>('customerPayments.getAll', params),
  create: (data: Partial<CustomerPayment>) =>
    invoke<ApiResponse<CustomerPayment>>('customerPayments.create', data),
};

// Suppliers
export const suppliersApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    invoke<ApiResponse<PaginatedResponse<Supplier>>>('suppliers.getAll', params),
  create: (data: Partial<Supplier>) =>
    invoke<ApiResponse<Supplier>>('suppliers.create', data),
  update: (data: { id: number } & Partial<Supplier>) =>
    invoke<ApiResponse<Supplier>>('suppliers.update', data),
  delete: (data: { id: number }) =>
    invoke<ApiResponse<void>>('suppliers.delete', data),
};

// Supplier Payments
export const supplierPaymentsApi = {
  getAll: (params?: { supplierId?: number; page?: number; limit?: number }) =>
    invoke<ApiResponse<PaginatedResponse<SupplierPayment>>>('supplierPayments.getAll', params),
  create: (data: Partial<SupplierPayment>) =>
    invoke<ApiResponse<SupplierPayment>>('supplierPayments.create', data),
};

// Purchases
export const purchasesApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string; supplierId?: number }) =>
    invoke<ApiResponse<PaginatedResponse<Purchase>>>('purchases.getAll', params),
  create: (data: Partial<Purchase>) =>
    invoke<ApiResponse<Purchase>>('purchases.create', data),
  update: (data: { id: number } & Partial<Purchase>) =>
    invoke<ApiResponse<Purchase>>('purchases.update', data),
  delete: (data: { id: number }) =>
    invoke<ApiResponse<void>>('purchases.delete', data),
};

// Sales
export const salesApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string; customerId?: number; dateFrom?: string; dateTo?: string }) =>
    invoke<ApiResponse<PaginatedResponse<Sale>>>('sales.getAll', params),
  create: (data: Partial<Sale>) =>
    invoke<ApiResponse<Sale>>('sales.create', data),
  getOne: (data: { id: number }) =>
    invoke<ApiResponse<Sale>>('sales.getOne', data),
};

// Invoices
export const invoicesApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string; customerId?: number }) =>
    invoke<ApiResponse<PaginatedResponse<Invoice>>>('invoices.getAll', params),
  create: (data: Partial<Invoice>) =>
    invoke<ApiResponse<Invoice>>('invoices.create', data),
  update: (data: { id: number } & Partial<Invoice>) =>
    invoke<ApiResponse<Invoice>>('invoices.update', data),
};

// Expenses
export const expensesApi = {
  getAll: (params?: { page?: number; limit?: number; categoryId?: number; dateFrom?: string; dateTo?: string }) =>
    invoke<ApiResponse<PaginatedResponse<Expense>>>('expenses.getAll', params),
  create: (data: Partial<Expense>) =>
    invoke<ApiResponse<Expense>>('expenses.create', data),
  delete: (data: { id: number }) =>
    invoke<ApiResponse<void>>('expenses.delete', data),
};

// Expense Categories
export const expenseCategoriesApi = {
  getAll: () => invoke<ApiResponse<ExpenseCategory[]>>('expenseCategories.getAll'),
};

// Employees
export const employeesApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    invoke<ApiResponse<PaginatedResponse<Employee>>>('employees.getAll', params),
  create: (data: Partial<Employee>) =>
    invoke<ApiResponse<Employee>>('employees.create', data),
  update: (data: { id: number } & Partial<Employee>) =>
    invoke<ApiResponse<Employee>>('employees.update', data),
};

// Attendance
export const attendanceApi = {
  getAll: (params?: { employeeId?: number; date?: string; dateFrom?: string; dateTo?: string }) =>
    invoke<ApiResponse<Attendance[]>>('attendance.getAll', params),
  create: (data: Partial<Attendance>) =>
    invoke<ApiResponse<Attendance>>('attendance.create', data),
};

// Branches
export const branchesApi = {
  getAll: () => invoke<ApiResponse<Branch[]>>('branches.getAll'),
  create: (data: Partial<Branch>) =>
    invoke<ApiResponse<Branch>>('branches.create', data),
};

// Payments
export const paymentsApi = {
  getAll: (params?: { page?: number; limit?: number }) =>
    invoke<ApiResponse<PaginatedResponse<CustomerPayment | SupplierPayment>>>('payments.getAll', params),
};

// Notifications
export const notificationsApi = {
  getAll: () => invoke<ApiResponse<Notification[]>>('notifications.getAll'),
  markRead: (data: { id: number }) =>
    invoke<ApiResponse<void>>('notifications.markRead', data),
  markAllRead: () => invoke<ApiResponse<void>>('notifications.markAllRead'),
};

// Reports
export const reportsApi = {
  getSalesReport: (params?: { dateFrom?: string; dateTo?: string; branchId?: number }) =>
    invoke<ApiResponse<any>>('reports.getSalesReport', params),
  getInventoryReport: (params?: { branchId?: number }) =>
    invoke<ApiResponse<any>>('reports.getInventoryReport', params),
  getFinancialReport: (params?: { dateFrom?: string; dateTo?: string }) =>
    invoke<ApiResponse<any>>('reports.getFinancialReport', params),
  getKhataReport: (params?: { customerId?: number; dateFrom?: string; dateTo?: string }) =>
    invoke<ApiResponse<any>>('reports.getKhataReport', params),
};

// Settings
export const settingsApi = {
  getCompany: () => invoke<ApiResponse<Company>>('settings.getCompany'),
  updateCompany: (data: Partial<Company>) =>
    invoke<ApiResponse<Company>>('settings.updateCompany', data),
};

// Backup
export const backupApi = {
  create: () => invoke<ApiResponse<{ path: string }>>('backup.create'),
  restore: (data: { path: string }) => invoke<ApiResponse<void>>('backup.restore', data),
};

// Audit Log
export const auditLogApi = {
  getAll: (params?: { page?: number; limit?: number; entity?: string; userId?: number }) =>
    invoke<ApiResponse<PaginatedResponse<AuditLog>>>('auditLog.getAll', params),
};

// Global Search
export const searchApi = {
  global: (data: { query: string }) =>
    invoke<ApiResponse<{ customers: Customer[]; products: Product[]; suppliers: Supplier[] }>>('search.global', data),
};

export { ApiError };
