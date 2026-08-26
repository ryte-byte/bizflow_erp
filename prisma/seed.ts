import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const now = new Date()
const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000)

async function main() {
  // ─── Clean existing data ───────────────────────────────
  await prisma.$executeRawUnsafe('DELETE FROM AuditLog')
  await prisma.$executeRawUnsafe('DELETE FROM Notification')
  await prisma.$executeRawUnsafe('DELETE FROM Attendance')
  await prisma.$executeRawUnsafe('DELETE FROM Employee')
  await prisma.$executeRawUnsafe('DELETE FROM ExpenseCategory')
  await prisma.$executeRawUnsafe('DELETE FROM Expense')
  await prisma.$executeRawUnsafe('DELETE FROM InvoiceItem')
  await prisma.$executeRawUnsafe('DELETE FROM InvoicePayment')
  await prisma.$executeRawUnsafe('DELETE FROM Invoice')
  await prisma.$executeRawUnsafe('DELETE FROM CustomerLedger')
  await prisma.$executeRawUnsafe('DELETE FROM CustomerPayment')
  await prisma.$executeRawUnsafe('DELETE FROM SupplierPayment')
  await prisma.$executeRawUnsafe('DELETE FROM SalePayment')
  await prisma.$executeRawUnsafe('DELETE FROM SaleItem')
  await prisma.$executeRawUnsafe('DELETE FROM Sale')
  await prisma.$executeRawUnsafe('DELETE FROM PurchaseItem')
  await prisma.$executeRawUnsafe('DELETE FROM Purchase')
  await prisma.$executeRawUnsafe('DELETE FROM InventoryTransaction')
  await prisma.$executeRawUnsafe('DELETE FROM Product')
  await prisma.$executeRawUnsafe('DELETE FROM Brand')
  await prisma.$executeRawUnsafe('DELETE FROM ProductCategory')
  await prisma.$executeRawUnsafe('DELETE FROM Customer')
  await prisma.$executeRawUnsafe('DELETE FROM Supplier')
  await prisma.$executeRawUnsafe('DELETE FROM User')
  await prisma.$executeRawUnsafe('DELETE FROM Role')
  await prisma.$executeRawUnsafe('DELETE FROM Branch')
  await prisma.$executeRawUnsafe('DELETE FROM Company')

  console.log('✅ Cleaned existing data')

  // ─── Roles ──────────────────────────────────────────────
  const adminPermissions = JSON.stringify([
    'dashboard.view', 'pos.access',
    'products.view', 'products.create', 'products.edit', 'products.delete',
    'inventory.view', 'inventory.adjust',
    'purchases.view', 'purchases.create', 'purchases.edit',
    'customers.view', 'customers.create', 'customers.edit', 'customers.delete',
    'suppliers.view', 'suppliers.create', 'suppliers.edit',
    'expenses.view', 'expenses.create', 'expenses.delete',
    'invoices.view', 'invoices.create', 'invoices.edit',
    'payments.view', 'payments.create',
    'employees.view', 'employees.create', 'employees.edit',
    'reports.view',
    'branches.view', 'branches.create',
    'settings.manage', 'users.manage',
    'audit.view', 'notifications.view',
  ])

  const managerPermissions = JSON.stringify([
    'dashboard.view', 'pos.access',
    'products.view', 'products.create', 'products.edit',
    'inventory.view', 'inventory.adjust',
    'purchases.view', 'purchases.create', 'purchases.edit',
    'customers.view', 'customers.create', 'customers.edit',
    'suppliers.view', 'suppliers.create', 'suppliers.edit',
    'expenses.view', 'expenses.create',
    'invoices.view', 'invoices.create', 'invoices.edit',
    'payments.view', 'payments.create',
    'employees.view',
    'reports.view',
    'branches.view',
    'notifications.view',
  ])

  const cashierPermissions = JSON.stringify([
    'dashboard.view', 'pos.access',
    'products.view',
    'customers.view', 'customers.create',
    'invoices.view', 'invoices.create',
    'payments.view', 'payments.create',
    'notifications.view',
  ])

  const accountantPermissions = JSON.stringify([
    'dashboard.view',
    'products.view',
    'customers.view', 'customers.create', 'customers.edit',
    'suppliers.view', 'suppliers.create', 'suppliers.edit',
    'expenses.view', 'expenses.create', 'expenses.delete',
    'invoices.view', 'invoices.create', 'invoices.edit',
    'payments.view', 'payments.create',
    'reports.view',
    'notifications.view',
  ])

  const inventoryManagerPermissions = JSON.stringify([
    'dashboard.view',
    'products.view', 'products.create', 'products.edit',
    'inventory.view', 'inventory.adjust',
    'purchases.view', 'purchases.create', 'purchases.edit',
    'suppliers.view', 'suppliers.create', 'suppliers.edit',
    'notifications.view',
  ])

  const roleAdmin = await prisma.role.create({ data: { name: 'Admin', description: 'Full system access', permissions: adminPermissions, isSystem: true } })
  const roleManager = await prisma.role.create({ data: { name: 'Manager', description: 'Branch management access', permissions: managerPermissions, isSystem: true } })
  const roleCashier = await prisma.role.create({ data: { name: 'Cashier', description: 'POS and sales access', permissions: cashierPermissions, isSystem: true } })
  const roleAccountant = await prisma.role.create({ data: { name: 'Accountant', description: 'Financial management access', permissions: accountantPermissions, isSystem: true } })
  const roleInventoryManager = await prisma.role.create({ data: { name: 'Inventory Manager', description: 'Inventory and purchasing access', permissions: inventoryManagerPermissions, isSystem: true } })

  console.log('✅ Roles created')

  // ─── Company ────────────────────────────────────────────
  const company = await prisma.company.create({
    data: {
      name: 'Haseeb General Store',
      phone: '0300-1234567',
      email: 'info@haseebstore.com',
      address: 'Blue Area, G-8, Islamabad',
      taxNumber: '1234567-8',
      currency: 'PKR',
      taxRate: 17,
    },
  })

  console.log('✅ Company created')

  // ─── Branches ───────────────────────────────────────────
  const branchMain = await prisma.branch.create({
    data: { name: 'Main Branch', address: 'Blue Area, Islamabad', phone: '0300-1234567', companyId: company.id, isActive: true },
  })
  const branchSaddar = await prisma.branch.create({
    data: { name: 'Saddar Branch', address: 'Saddar, Rawalpindi', phone: '0300-7654321', companyId: company.id, isActive: true },
  })
  const branchBahria = await prisma.branch.create({
    data: { name: 'Bahria Branch', address: 'Bahria Town Phase 4', phone: '0300-1122333', companyId: company.id, isActive: true },
  })

  console.log('✅ Branches created')

  // ─── Users ──────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('admin123', 10)

  const userHaseeb = await prisma.user.create({
    data: { email: 'haseeb@haseebstore.com', passwordHash, name: 'Haseeb', phone: '0300-1234567', roleId: roleAdmin.id, branchId: branchMain.id },
  })
  const userSara = await prisma.user.create({
    data: { email: 'sara@haseebstore.com', passwordHash, name: 'Sara Malik', phone: '0301-2345678', roleId: roleManager.id, branchId: branchMain.id },
  })
  const userAli = await prisma.user.create({
    data: { email: 'ali@haseebstore.com', passwordHash, name: 'Ali Raza', phone: '0302-3456789', roleId: roleCashier.id, branchId: branchMain.id },
  })
  const userFatima = await prisma.user.create({
    data: { email: 'fatima@haseebstore.com', passwordHash, name: 'Fatima Noor', phone: '0303-4567890', roleId: roleAccountant.id, branchId: branchMain.id },
  })

  console.log('✅ Users created')

  // ─── Product Categories ─────────────────────────────────
  const catGroceries = await prisma.productCategory.create({ data: { name: 'Groceries' } })
  const catBeverages = await prisma.productCategory.create({ data: { name: 'Beverages' } })
  const catDairy = await prisma.productCategory.create({ data: { name: 'Dairy' } })
  const catSnacks = await prisma.productCategory.create({ data: { name: 'Snacks' } })
  const catCleaning = await prisma.productCategory.create({ data: { name: 'Cleaning' } })
  const catCooking = await prisma.productCategory.create({ data: { name: 'Cooking' } })
  const catFootwear = await prisma.productCategory.create({ data: { name: 'Footwear' } })
  const catHardware = await prisma.productCategory.create({ data: { name: 'Hardware' } })
  const catElectronics = await prisma.productCategory.create({ data: { name: 'Electronics' } })
  const catCosmetics = await prisma.productCategory.create({ data: { name: 'Cosmetics' } })
  const catPharmacy = await prisma.productCategory.create({ data: { name: 'Pharmacy' } })
  const catClothing = await prisma.productCategory.create({ data: { name: 'Clothing' } })

  console.log('✅ Product categories created')

  // ─── Brands ─────────────────────────────────────────────
  const brandCocaCola = await prisma.brand.create({ data: { name: 'Coca Cola' } })
  const brandNestle = await prisma.brand.create({ data: { name: 'Nestle' } })
  const brandLays = await prisma.brand.create({ data: { name: 'Lays' } })
  const brandSufi = await prisma.brand.create({ data: { name: 'Sufi' } })
  const brandSurfExcel = await prisma.brand.create({ data: { name: 'Surf Excel' } })
  const brandDalda = await prisma.brand.create({ data: { name: 'Dalda' } })
  const brandTapal = await prisma.brand.create({ data: { name: 'Tapal' } })
  const brandNational = await prisma.brand.create({ data: { name: 'National' } })
  const brandNike = await prisma.brand.create({ data: { name: 'Nike' } })

  console.log('✅ Brands created')

  // ─── Products ───────────────────────────────────────────
  const productData = [
    { name: 'Coca Cola 1.5L', sku: 'CC-1500', barcode: '890123456790', unit: 'bottle', purchasePrice: 175, sellingPrice: 250, wholesalePrice: 200, taxRate: 17, openingStock: 100, currentStock: 84, minimumStock: 20, categoryId: catBeverages.id, brandId: brandCocaCola.id, branchId: branchMain.id },
    { name: 'Nestle Milkpak 1L', sku: 'NM-1000', barcode: '890123456791', unit: 'carton', purchasePrice: 260, sellingPrice: 320, wholesalePrice: 280, taxRate: 17, openingStock: 50, currentStock: 42, minimumStock: 15, categoryId: catDairy.id, brandId: brandNestle.id, branchId: branchMain.id },
    { name: 'Lays Classic Salt', sku: 'LY-CS', barcode: '890123456792', unit: 'packet', purchasePrice: 60, sellingPrice: 80, wholesalePrice: 70, taxRate: 17, openingStock: 150, currentStock: 120, minimumStock: 30, categoryId: catSnacks.id, brandId: brandLays.id, branchId: branchMain.id },
    { name: 'Sufi Cooking Oil 1L', sku: 'SC-1000', barcode: '890123456793', unit: 'bottle', purchasePrice: 480, sellingPrice: 600, wholesalePrice: 520, taxRate: 17, openingStock: 30, currentStock: 28, minimumStock: 10, categoryId: catCooking.id, brandId: brandSufi.id, branchId: branchMain.id },
    { name: 'Surf Excel 1kg', sku: 'SE-1KG', barcode: '890123456794', unit: 'packet', purchasePrice: 320, sellingPrice: 420, wholesalePrice: 360, taxRate: 17, openingStock: 40, currentStock: 35, minimumStock: 15, categoryId: catCleaning.id, brandId: brandSurfExcel.id, branchId: branchMain.id },
    { name: 'Quetta Keema Naan', sku: 'QK-NAN', barcode: null, unit: 'piece', purchasePrice: 40, sellingPrice: 60, wholesalePrice: 50, taxRate: 0, openingStock: 60, currentStock: 50, minimumStock: 20, categoryId: catGroceries.id, brandId: null, branchId: branchMain.id },
    { name: 'Dalda Ghee 1kg', sku: 'DG-1KG', barcode: '890123456795', unit: 'tin', purchasePrice: 680, sellingPrice: 850, wholesalePrice: 750, taxRate: 17, openingStock: 25, currentStock: 18, minimumStock: 20, categoryId: catCooking.id, brandId: brandDalda.id, branchId: branchMain.id },
    { name: 'Tapal Danedar 500g', sku: 'TD-500', barcode: '890123456796', unit: 'packet', purchasePrice: 280, sellingPrice: 380, wholesalePrice: 320, taxRate: 17, openingStock: 80, currentStock: 65, minimumStock: 20, categoryId: catGroceries.id, brandId: brandTapal.id, branchId: branchMain.id },
    { name: 'National Ketchup 500g', sku: 'NK-500', barcode: '890123456797', unit: 'bottle', purchasePrice: 120, sellingPrice: 180, wholesalePrice: 140, taxRate: 17, openingStock: 50, currentStock: 45, minimumStock: 15, categoryId: catGroceries.id, brandId: brandNational.id, branchId: branchMain.id },
    { name: 'Pepsi 1.5L', sku: 'PP-1500', barcode: '890123456798', unit: 'bottle', purchasePrice: 175, sellingPrice: 250, wholesalePrice: 200, taxRate: 17, openingStock: 100, currentStock: 90, minimumStock: 20, categoryId: catBeverages.id, brandId: brandCocaCola.id, branchId: branchMain.id },
    { name: 'Nike Running Shoes', sku: 'NK-RUN-42', barcode: '890123456799', unit: 'pair', purchasePrice: 7000, sellingPrice: 9500, wholesalePrice: 8000, taxRate: 17, openingStock: 20, currentStock: 14, minimumStock: 5, categoryId: catFootwear.id, brandId: brandNike.id, branchId: branchMain.id },
    { name: 'Hammer Steel 500g', sku: 'HS-500', barcode: '890123456800', unit: 'piece', purchasePrice: 450, sellingPrice: 650, wholesalePrice: 500, taxRate: 17, openingStock: 15, currentStock: 0, minimumStock: 10, categoryId: catHardware.id, brandId: null, branchId: branchMain.id },
  ]

  const products = []
  for (const p of productData) {
    products.push(await prisma.product.create({ data: p }))
  }

  console.log('✅ Products created')

  // ─── Customers ──────────────────────────────────────────
  const custAhmed = await prisma.customer.create({
    data: { name: 'Ahmed Khan', phone: '0300-1234567', email: 'ahmed@khan.com', address: 'Satellite Town, Rawalpindi', creditLimit: 100000 },
  })
  const custMuhammadAli = await prisma.customer.create({
    data: { name: 'Muhammad Ali', phone: '0301-1234567', email: 'ali@trading.com', address: 'F-8, Islamabad', creditLimit: 50000 },
  })
  const custFatimaStores = await prisma.customer.create({
    data: { name: 'Fatima Stores', phone: '0321-7654321', email: 'fatima@stores.com', address: 'G-9, Islamabad', creditLimit: 200000 },
  })
  const custSaraTrading = await prisma.customer.create({
    data: { name: 'Sara Trading Co.', phone: '0333-9876543', email: 'sara@trading.com', address: 'Blue Area, Islamabad', creditLimit: 500000 },
  })

  console.log('✅ Customers created')

  // ─── Suppliers ──────────────────────────────────────────
  const suppRashid = await prisma.supplier.create({
    data: { name: 'Rashid Ahmed', companyName: 'Cola & Co. Distributors', phone: '0300-9876543', email: 'rashid@colaco.com', address: 'Industrial Area, Islamabad', openingBalance: 300000 },
  })
  const suppImran = await prisma.supplier.create({
    data: { name: 'Imran Khan', companyName: 'Nestle Pakistan', phone: '0321-1112222', email: 'imran@nestle.pk', address: 'Clifton, Karachi', openingBalance: 0 },
  })
  const suppBilal = await prisma.supplier.create({
    data: { name: 'Bilal Malik', companyName: 'Sufi International', phone: '0333-5556666', email: 'bilal@sufi.com', address: 'Site Area, Lahore', openingBalance: 300000 },
  })

  console.log('✅ Suppliers created')

  // ─── Expense Categories ─────────────────────────────────
  const expCatRent = await prisma.expenseCategory.create({ data: { name: 'Rent' } })
  const expCatElectricity = await prisma.expenseCategory.create({ data: { name: 'Electricity' } })
  const expCatSalaries = await prisma.expenseCategory.create({ data: { name: 'Salaries' } })
  const expCatTransport = await prisma.expenseCategory.create({ data: { name: 'Transport' } })
  const expCatInternet = await prisma.expenseCategory.create({ data: { name: 'Internet' } })
  const expCatMaintenance = await prisma.expenseCategory.create({ data: { name: 'Maintenance' } })
  const expCatMarketing = await prisma.expenseCategory.create({ data: { name: 'Marketing' } })
  const expCatUtilities = await prisma.expenseCategory.create({ data: { name: 'Utilities' } })
  const expCatMisc = await prisma.expenseCategory.create({ data: { name: 'Miscellaneous' } })

  console.log('✅ Expense categories created')

  // ─── Expenses ───────────────────────────────────────────
  await prisma.expense.create({ data: { amount: 45000, description: 'Monthly rent - Main Branch', date: daysAgo(5), paymentMethod: 'bank_transfer', categoryId: expCatRent.id, branchId: branchMain.id, userId: userFatima.id } })
  await prisma.expense.create({ data: { amount: 12400, description: 'Electricity bill - June', date: daysAgo(4), paymentMethod: 'cash', categoryId: expCatUtilities.id, branchId: branchMain.id, userId: userFatima.id } })
  await prisma.expense.create({ data: { amount: 120000, description: 'Staff salaries - June', date: daysAgo(3), paymentMethod: 'bank_transfer', categoryId: expCatSalaries.id, branchId: branchMain.id, userId: userFatima.id } })
  await prisma.expense.create({ data: { amount: 8500, description: 'Delivery transport charges', date: daysAgo(2), paymentMethod: 'cash', categoryId: expCatTransport.id, branchId: branchMain.id, userId: userFatima.id } })
  await prisma.expense.create({ data: { amount: 6500, description: 'AC maintenance and service', date: daysAgo(1), paymentMethod: 'cash', categoryId: expCatMaintenance.id, branchId: branchMain.id, userId: userFatima.id } })

  console.log('✅ Expenses created')

  // ─── Employees ──────────────────────────────────────────
  const empAli = await prisma.employee.create({ data: { name: 'Ali Raza', phone: '0302-3456789', email: 'ali@haseebstore.com', salary: 35000, joiningDate: daysAgo(365), status: 'active', branchId: branchMain.id, userId: userAli.id } })
  const empSara = await prisma.employee.create({ data: { name: 'Sara Malik', phone: '0301-2345678', email: 'sara@haseebstore.com', salary: 55000, joiningDate: daysAgo(400), status: 'active', branchId: branchMain.id, userId: userSara.id } })
  const empBilal = await prisma.employee.create({ data: { name: 'Bilal Ahmed', phone: '0304-5678901', email: 'bilal@haseebstore.com', salary: 30000, joiningDate: daysAgo(200), status: 'active', branchId: branchSaddar.id } })
  const empFatima = await prisma.employee.create({ data: { name: 'Fatima Noor', phone: '0303-4567890', email: 'fatima@haseebstore.com', salary: 45000, joiningDate: daysAgo(300), status: 'active', branchId: branchMain.id, userId: userFatima.id } })

  console.log('✅ Employees created')

  // ─── Notifications ──────────────────────────────────────
  await prisma.notification.create({ data: { title: 'Product Out of Stock', message: 'Product "Cement 50kg" is out of stock and needs restocking.', type: 'error', isRead: false } })
  await prisma.notification.create({ data: { title: 'Low Stock Alert', message: '18 products are below their minimum stock level.', type: 'warning', isRead: false } })
  await prisma.notification.create({ data: { title: 'Overdue Credit', message: 'Customer Ahmed Khan has overdue credit of PKR 15,000.', type: 'error', isRead: false } })
  await prisma.notification.create({ data: { title: 'Payment Received', message: 'Payment of PKR 25,000 received from Muhammad Ali.', type: 'success', isRead: true } })
  await prisma.notification.create({ data: { title: 'Supplier Payment Due', message: 'Supplier payment of PKR 50,000 to Cola & Co. Distributors is due tomorrow.', type: 'warning', isRead: false } })

  console.log('✅ Notifications created')

  // ─── Sales, SaleItems, SalePayments, Invoices ───────────

  // Helper to create a full sale with items, payment, and invoice
  async function createSale(opts: {
    invoiceNumber: string
    subtotal: number
    discount: number
    taxAmount: number
    grandTotal: number
    paymentStatus: string
    customerId: string | null
    userId: string
    branchId: string
    items: { productId: number; quantity: number; unitPrice: number; discount: number; taxRate: number }[]
    paymentMethod: string
    paymentAmount: number
    createdAt: Date
  }) {
    const sale = await prisma.sale.create({
      data: {
        invoiceNumber: opts.invoiceNumber,
        subtotal: opts.subtotal,
        discount: opts.discount,
        taxAmount: opts.taxAmount,
        grandTotal: opts.grandTotal,
        status: 'completed',
        paymentStatus: opts.paymentStatus,
        customerId: opts.customerId,
        branchId: opts.branchId,
        userId: opts.userId,
        createdAt: opts.createdAt,
      },
    })

    for (const item of opts.items) {
      const product = products[item.productId]
      const itemTax = Math.round(item.unitPrice * item.quantity * (item.taxRate / 100))
      const itemTotal = Math.round(item.unitPrice * item.quantity - item.discount + itemTax)
      await prisma.saleItem.create({
        data: {
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount,
          taxRate: item.taxRate,
          taxAmount: itemTax,
          total: itemTotal,
          saleId: sale.id,
          productId: product.id,
        },
      })
    }

    await prisma.salePayment.create({
      data: {
        amount: opts.paymentAmount,
        method: opts.paymentMethod,
        saleId: sale.id,
      },
    })

    // Create invoice
    const invoiceStatus = opts.paymentStatus === 'paid' ? 'paid' : 'partial'
    await prisma.invoice.create({
      data: {
        invoiceNumber: opts.invoiceNumber,
        subtotal: opts.subtotal,
        discount: opts.discount,
        taxAmount: opts.taxAmount,
        grandTotal: opts.grandTotal,
        amountPaid: opts.paymentAmount,
        status: invoiceStatus,
        customerId: opts.customerId,
        saleId: sale.id,
        createdAt: opts.createdAt,
      },
    })

    return sale
  }

  // Sale 1: INV-10478 — Sara Trading Co., PKR 128,000, Bank Transfer, Paid
  await createSale({
    invoiceNumber: 'INV-10478',
    subtotal: 110000,
    discount: 0,
    taxAmount: 18700,
    grandTotal: 128700,
    paymentStatus: 'paid',
    customerId: custSaraTrading.id,
    userId: userAli.id,
    branchId: branchMain.id,
    items: [
      { productId: 0, quantity: 200, unitPrice: 175, discount: 0, taxRate: 17 },  // Coca Cola 1.5L
      { productId: 4, quantity: 100, unitPrice: 320, discount: 0, taxRate: 17 },  // Surf Excel 1kg
    ],
    paymentMethod: 'bank_transfer',
    paymentAmount: 128700,
    createdAt: daysAgo(0),
  })

  // Sale 2: INV-10479 — Muhammad Ali, PKR 3,450, Cash, Paid
  await createSale({
    invoiceNumber: 'INV-10479',
    subtotal: 2949,
    discount: 0,
    taxAmount: 501,
    grandTotal: 3450,
    paymentStatus: 'paid',
    customerId: custMuhammadAli.id,
    userId: userAli.id,
    branchId: branchMain.id,
    items: [
      { productId: 1, quantity: 5, unitPrice: 320, discount: 0, taxRate: 17 },   // Nestle Milkpak
      { productId: 2, quantity: 10, unitPrice: 80, discount: 0, taxRate: 17 },   // Lays
      { productId: 5, quantity: 5, unitPrice: 60, discount: 0, taxRate: 0 },     // Naan
    ],
    paymentMethod: 'cash',
    paymentAmount: 3450,
    createdAt: daysAgo(1),
  })

  // Sale 3: INV-10480 — Fatima Stores, PKR 45,200, Credit, Partial (paid 30,000)
  await createSale({
    invoiceNumber: 'INV-10480',
    subtotal: 38632,
    discount: 0,
    taxAmount: 6568,
    grandTotal: 45200,
    paymentStatus: 'partial',
    customerId: custFatimaStores.id,
    userId: userSara.id,
    branchId: branchMain.id,
    items: [
      { productId: 3, quantity: 40, unitPrice: 600, discount: 0, taxRate: 17 },   // Sufi Oil
      { productId: 6, quantity: 10, unitPrice: 850, discount: 0, taxRate: 17 },   // Dalda Ghee
    ],
    paymentMethod: 'cash',
    paymentAmount: 30000,
    createdAt: daysAgo(2),
  })

  // Sale 4: INV-10481 — Ahmed Khan, PKR 8,900, Card, Paid
  await createSale({
    invoiceNumber: 'INV-10481',
    subtotal: 7607,
    discount: 0,
    taxAmount: 1293,
    grandTotal: 8900,
    paymentStatus: 'paid',
    customerId: custAhmed.id,
    userId: userAli.id,
    branchId: branchMain.id,
    items: [
      { productId: 7, quantity: 10, unitPrice: 380, discount: 0, taxRate: 17 },   // Tapal Danedar
      { productId: 8, quantity: 5, unitPrice: 180, discount: 0, taxRate: 17 },    // National Ketchup
      { productId: 9, quantity: 10, unitPrice: 250, discount: 0, taxRate: 17 },   // Pepsi
    ],
    paymentMethod: 'card',
    paymentAmount: 8900,
    createdAt: daysAgo(3),
  })

  // Sale 5: INV-10482 — Walk-in, PKR 12,450, Cash, Paid
  await createSale({
    invoiceNumber: 'INV-10482',
    subtotal: 10641,
    discount: 0,
    taxAmount: 1809,
    grandTotal: 12450,
    paymentStatus: 'paid',
    customerId: null,
    userId: userAli.id,
    branchId: branchMain.id,
    items: [
      { productId: 10, quantity: 1, unitPrice: 9500, discount: 0, taxRate: 17 },  // Nike Shoes
    ],
    paymentMethod: 'cash',
    paymentAmount: 12450,
    createdAt: daysAgo(4),
  })

  console.log('✅ Sales, SaleItems, SalePayments, Invoices created')

  // ─── Customer Ledger ────────────────────────────────────
  // Fatima Stores credit sale (INV-10480): owes 15,200 after partial payment
  const fatimaCreditAmount = 15200
  await prisma.customerLedger.create({
    data: {
      type: 'credit',
      amount: fatimaCreditAmount,
      balance: fatimaCreditAmount,
      description: 'Credit sale - INV-10480',
      reference: 'INV-10480',
      customerId: custFatimaStores.id,
    },
  })

  // Muhammad Ali — assume a previous credit of 2,500
  await prisma.customerLedger.create({
    data: {
      type: 'credit',
      amount: 2500,
      balance: 2500,
      description: 'Opening credit balance',
      reference: 'OPENING',
      customerId: custMuhammadAli.id,
    },
  })

  console.log('✅ Customer ledger entries created')

  // ─── Audit Logs ─────────────────────────────────────────
  await prisma.auditLog.create({ data: { action: 'created', entity: 'Sale', entityId: null, userId: userAli.id } })
  await prisma.auditLog.create({ data: { action: 'created', entity: 'Sale', entityId: null, userId: userSara.id } })
  await prisma.auditLog.create({ data: { action: 'updated', entity: 'Product', entityId: null, userId: userHaseeb.id } })
  await prisma.auditLog.create({ data: { action: 'created', entity: 'Expense', entityId: null, userId: userFatima.id } })

  console.log('✅ Audit logs created')

  // ─── Attendance ─────────────────────────────────────────
  await prisma.attendance.create({ data: { date: daysAgo(0), status: 'present', employeeId: empAli.id, userId: userAli.id } })
  await prisma.attendance.create({ data: { date: daysAgo(0), status: 'present', employeeId: empSara.id, userId: userSara.id } })
  await prisma.attendance.create({ data: { date: daysAgo(0), status: 'present', employeeId: empFatima.id, userId: userFatima.id } })
  await prisma.attendance.create({ data: { date: daysAgo(1), status: 'late', employeeId: empAli.id, userId: userAli.id } })
  await prisma.attendance.create({ data: { date: daysAgo(1), status: 'present', employeeId: empSara.id, userId: userSara.id } })
  await prisma.attendance.create({ data: { date: daysAgo(2), status: 'absent', employeeId: empBilal.id } })

  console.log('✅ Attendance records created')

  // ─── Done ───────────────────────────────────────────────
  console.log('\n🎉 Seed data populated successfully!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
