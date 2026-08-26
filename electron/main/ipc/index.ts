import { registerAuthHandlers } from './auth'
import { registerDashboardHandlers } from './dashboard'
import { registerProductHandlers } from './products'
import { registerCategoryHandlers } from './categories'
import { registerBrandHandlers } from './brands'
import { registerInventoryHandlers } from './inventory'
import { registerCustomerHandlers } from './customers'
import { registerCustomerLedgerHandlers } from './customerLedger'
import { registerCustomerPaymentHandlers } from './customerPayments'
import { registerSupplierHandlers } from './suppliers'
import { registerSupplierPaymentHandlers } from './supplierPayments'
import { registerPurchaseHandlers } from './purchases'
import { registerSaleHandlers } from './sales'
import { registerInvoiceHandlers } from './invoices'
import { registerExpenseHandlers } from './expenses'
import { registerExpenseCategoryHandlers } from './expenseCategories'
import { registerEmployeeHandlers } from './employees'
import { registerAttendanceHandlers } from './attendance'
import { registerBranchHandlers } from './branches'
import { registerPaymentHandlers } from './payments'
import { registerNotificationHandlers } from './notifications'
import { registerReportHandlers } from './reports'
import { registerSettingsHandlers } from './settings'
import { registerBackupHandlers } from './backup'
import { registerAuditLogHandlers } from './auditLog'
import { registerSearchHandlers } from './search'

export function registerAllHandlers() {
  registerAuthHandlers()
  registerDashboardHandlers()
  registerProductHandlers()
  registerCategoryHandlers()
  registerBrandHandlers()
  registerInventoryHandlers()
  registerCustomerHandlers()
  registerCustomerLedgerHandlers()
  registerCustomerPaymentHandlers()
  registerSupplierHandlers()
  registerSupplierPaymentHandlers()
  registerPurchaseHandlers()
  registerSaleHandlers()
  registerInvoiceHandlers()
  registerExpenseHandlers()
  registerExpenseCategoryHandlers()
  registerEmployeeHandlers()
  registerAttendanceHandlers()
  registerBranchHandlers()
  registerPaymentHandlers()
  registerNotificationHandlers()
  registerReportHandlers()
  registerSettingsHandlers()
  registerBackupHandlers()
  registerAuditLogHandlers()
  registerSearchHandlers()
}
