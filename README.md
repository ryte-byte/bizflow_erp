# BizFlow ERP

A complete, production-ready Business ERP + POS desktop application built with Electron, React, TypeScript, and SQLite. Designed for small and medium-sized businesses in Pakistan.

## Features

- **POS / Billing** — Fast point-of-sale with barcode support, cart management, split payments, and receipt generation
- **Products** — Full CRUD with SKU, barcode, categories, brands, pricing tiers (purchase/selling/wholesale)
- **Inventory** — Real-time stock tracking, adjustments, transfers, low/out-of-stock alerts
- **Purchases** — Purchase orders, supplier management, stock receiving
- **Customers** — Customer profiles, purchase history, credit management
- **Khata / Credit** — Customer ledger (hissab kitab), credit sales, payments, statements
- **Suppliers** — Supplier management, payment tracking, purchase history
- **Expenses** — Expense tracking by category with payment methods
- **Invoices** — Invoice generation, payment tracking, status management
- **Payments** — Customer payments, supplier payments, expense payments, refunds
- **Reports** — Sales, inventory, financial, customer, and supplier reports with charts
- **Employees** — Employee management, attendance tracking, salary info
- **Branches** — Multi-branch support with branch-specific data
- **Notifications** — Real-time alerts for low stock, overdue payments, etc.
- **Settings** — Business settings, user management, backup/restore, theme toggle
- **Dark Mode** — Full light/dark theme support
- **Offline-First** — Works without internet, SQLite as local data source
- **Backup & Restore** — Database backup and restore functionality
- **Audit Log** — Tracks important actions across the system

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | Electron 32, Electron Builder |
| Frontend | React 18, TypeScript, React Router 6 |
| Styling | Tailwind CSS 3.4 |
| State | Zustand |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| Database | SQLite (via better-sqlite3) |
| ORM | Prisma 5 |
| Build | Vite 5 |

## Requirements

- Node.js 18+
- npm 9+

## Installation

```bash
# Clone the repository
git clone <repo-url>
cd bizflow-erp

# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Seed development data
npm run prisma:seed
```

## Development

```bash
# Start the Vite dev server
npm run dev

# In another terminal, start Electron (after Vite is ready)
npx electron .
```

Or use the combined command:

```bash
npm run electron:dev
```

## Database Setup

The application uses SQLite via Prisma ORM.

```bash
# Generate Prisma client
npx prisma generate

# Create/update database schema
npx prisma migrate dev

# Seed with demo data
npm run prisma:seed

# Open Prisma Studio (visual database browser)
npx prisma studio
```

### Demo Credentials

| Email | Password | Role |
|-------|----------|------|
| admin@bizflow.com | admin123 | Admin |
| sara@bizflow.com | admin123 | Manager |
| ali@bizflow.com | admin123 | Cashier |
| fatima@bizflow.com | admin123 | Accountant |

## Prisma

The Prisma schema is defined in `prisma/schema.prisma`. Key models:

- **Auth**: User, Role
- **Business**: Company, Branch
- **Products**: Product, ProductCategory, Brand, InventoryTransaction
- **People**: Customer, Supplier, Employee, Attendance
- **Sales**: Sale, SaleItem, SalePayment
- **Purchases**: Purchase, PurchaseItem
- **Finance**: Invoice, InvoiceItem, Expense, ExpenseCategory
- **Ledger**: CustomerLedger, CustomerPayment, SupplierPayment, InvoicePayment
- **System**: Notification, AuditLog

## Running the App

```bash
# Development
npm run dev

# Production build
npm run build

# Run built app
npx electron .
```

## Building

```bash
# Build for current platform
npm run package

# Build for specific platform
npm run package:win    # Windows (NSIS installer)
npm run package:mac    # macOS (DMG)
npm run package:linux  # Linux (AppImage)
```

Build output is placed in the `release/` directory.

## Project Structure

```
bizflow-erp/
├── design/              # UI/UX design source (source of truth)
├── electron/
│   ├── main/
│   │   ├── main.ts      # Electron main process
│   │   ├── ipc/         # IPC handler modules
│   │   └── services/    # Prisma client, etc.
│   └── preload/
│       └── preload.ts   # Context bridge
├── src/
│   ├── app/             # Router, providers, stores
│   ├── components/      # Shared UI components
│   ├── features/        # Feature modules (each page)
│   ├── hooks/           # Custom React hooks
│   ├── lib/             # API wrapper, utilities
│   ├── types/           # TypeScript types
│   └── utils/           # Helper functions
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Development seed data
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── electron-builder.yml
```

## Architecture

```
React UI → Feature Components → API Layer → Electron IPC → Prisma → SQLite
```

- **React UI** renders the interface
- **Feature Components** contain page-specific logic
- **API Layer** (`src/lib/api.ts`) wraps all IPC calls with TypeScript types
- **Electron IPC** (`electron/main/ipc/`) handles business logic
- **Prisma** ORM manages database queries
- **SQLite** stores all data locally

## Electron IPC

All communication between renderer and main process goes through IPC channels:

```typescript
// Renderer side
const result = await window.electronAPI.products.getAll({ page: 1, limit: 20 })

// Main process handler
ipcMain.handle('products:getAll', async (event, params) => {
  const prisma = getPrisma()
  const products = await prisma.product.findMany({ ... })
  return { success: true, data: { data: products, total, page, limit } }
})
```

## Authentication

- Passwords are hashed with bcryptjs
- Session is stored in memory (main process)
- Context isolation prevents direct Node.js access
- Role-based access control (RBAC) with 5 default roles

## RBAC

| Role | Access |
|------|--------|
| Admin | Full access to all modules |
| Manager | Sales, inventory, customers, suppliers, reports |
| Cashier | POS and sales only |
| Accountant | Payments, expenses, invoices, reports |
| Inventory Manager | Products, inventory, purchases |

## Testing

```bash
# Run type checking
npm run typecheck

# Run linting
npm run lint
```

## Environment Variables

Create a `.env` file:

```
DATABASE_URL="file:./prisma/dev.db"
NODE_ENV=development
```

## Backup & Restore

The application includes built-in backup functionality:

- **Backup**: Copies the SQLite database to a user-selected location
- **Restore**: Replaces the current database with a backup file
- Automatic daily backups can be enabled in Settings

## Troubleshooting

**Database not found**
```bash
npx prisma migrate dev
npm run prisma:seed
```

**Electron won't start**
```bash
npm run build
npx electron .
```

**Build errors**
```bash
npx tsc --noEmit    # Check TypeScript errors
npm run build       # Full build
```

---

*The `design/` directory contains the approved UI/UX designs used as the source of truth for frontend implementation.*
