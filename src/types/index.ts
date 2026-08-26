export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  branchId: number | null;
  createdAt: string;
  updatedAt: string;
}

export type Role = 'admin' | 'manager' | 'cashier' | 'viewer';

export interface Company {
  id: number;
  name: string;
  address: string;
  phone: string;
  email: string;
  logo: string | null;
 NTN: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Branch {
  id: number;
  name: string;
  address: string;
  phone: string;
  createdAt: string;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  barcode: string | null;
  categoryId: number;
  brandId: number | null;
  costPrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  unit: string;
  description: string | null;
  image: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category?: ProductCategory;
  brand?: Brand;
}

export interface ProductCategory {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface Brand {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  balance: number;
  creditLimit: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  balance: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Sale {
  id: number;
  invoiceNumber: string;
  customerId: number | null;
  branchId: number;
  userId: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  due: number;
  paymentMethod: string;
  status: 'completed' | 'pending' | 'cancelled';
  notes: string | null;
  createdAt: string;
  items?: SaleItem[];
  payments?: SalePayment[];
  customer?: Customer;
}

export interface SaleItem {
  id: number;
  saleId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
  product?: Product;
}

export interface SalePayment {
  id: number;
  saleId: number;
  amount: number;
  method: string;
  reference: string | null;
  createdAt: string;
}

export interface Purchase {
  id: number;
  poNumber: string;
  supplierId: number;
  branchId: number;
  userId: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  due: number;
  status: 'received' | 'pending' | 'cancelled';
  notes: string | null;
  createdAt: string;
  items?: PurchaseItem[];
  supplier?: Supplier;
}

export interface PurchaseItem {
  id: number;
  purchaseId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  total: number;
  product?: Product;
}

export interface Invoice {
  id: number;
  invoiceNumber: string;
  customerId: number;
  saleId: number | null;
  subtotal: number;
  tax: number;
  total: number;
  due: number;
  status: 'unpaid' | 'partial' | 'paid';
  dueDate: string | null;
  notes: string | null;
  createdAt: string;
  items?: InvoiceItem[];
  customer?: Customer;
}

export interface InvoiceItem {
  id: number;
  invoiceId: number;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Expense {
  id: number;
  description: string;
  amount: number;
  categoryId: number;
  branchId: number;
  userId: number;
  date: string;
  paymentMethod: string;
  receipt: string | null;
  notes: string | null;
  createdAt: string;
  category?: ExpenseCategory;
  user?: User;
}

export interface ExpenseCategory {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface Employee {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  cnic: string | null;
  position: string;
  salary: number;
  branchId: number;
  hireDate: string;
  isActive: boolean;
  address: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Attendance {
  id: number;
  employeeId: number;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: 'present' | 'absent' | 'late' | 'half_day' | 'leave';
  notes: string | null;
  employee?: Employee;
}

export interface CustomerLedger {
  id: number;
  customerId: number;
  type: 'sale' | 'payment' | 'adjustment' | 'opening';
  description: string;
  debit: number;
  credit: number;
  balance: number;
  referenceId: number | null;
  createdAt: string;
  customer?: Customer;
}

export interface CustomerPayment {
  id: number;
  customerId: number;
  amount: number;
  method: 'cash' | 'bank' | 'jazzcash' | 'easypaisa' | 'other';
  reference: string | null;
  notes: string | null;
  createdAt: string;
  customer?: Customer;
}

export interface SupplierPayment {
  id: number;
  supplierId: number;
  amount: number;
  method: 'cash' | 'bank' | 'jazzcash' | 'easypaisa' | 'other';
  reference: string | null;
  notes: string | null;
  createdAt: string;
  supplier?: Supplier;
}

export interface InventoryTransaction {
  id: number;
  productId: number;
  type: 'in' | 'out' | 'adjustment' | 'return';
  quantity: number;
  reference: string | null;
  notes: string | null;
  userId: number;
  createdAt: string;
  product?: Product;
  user?: User;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  isRead: boolean;
  link: string | null;
  createdAt: string;
}

export interface AuditLog {
  id: number;
  userId: number;
  action: string;
  entity: string;
  entityId: number | null;
  oldData: string | null;
  newData: string | null;
  ip: string | null;
  createdAt: string;
  user?: User;
}

export interface DashboardStats {
  totalSales: number;
  totalPurchases: number;
  totalExpenses: number;
  totalCustomers: number;
  totalSuppliers: number;
  totalProducts: number;
  lowStockCount: number;
  pendingInvoices: number;
  salesToday: number;
  salesThisMonth: number;
  recentSales: Sale[];
  topProducts: { name: string; count: number; total: number }[];
  monthlySales: { month: string; sales: number; purchases: number }[];
  expenseBreakdown: { category: string; amount: number }[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}
