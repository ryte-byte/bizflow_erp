import React from 'react';
import { RouteObject } from 'react-router-dom';

const PageLoader = () => (
  <div className="flex h-screen items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
  </div>
);

function lazyImport(factory: () => Promise<{ default: React.ComponentType }>) {
  const Component = React.lazy(factory);
  return (
    <React.Suspense fallback={<PageLoader />}>
      <Component />
    </React.Suspense>
  );
}

const LoginPage = React.lazy(() => import('@/features/login/LoginPage'));
const MainLayout = React.lazy(() => import('@/features/layout/MainLayout'));
const Dashboard = React.lazy(() => import('@/features/dashboard/Dashboard'));
const POS = React.lazy(() => import('@/features/pos/POS'));
const Products = React.lazy(() => import('@/features/products/Products'));
const Inventory = React.lazy(() => import('@/features/inventory/Inventory'));
const Purchases = React.lazy(() => import('@/features/purchases/Purchases'));
const Customers = React.lazy(() => import('@/features/customers/Customers'));
const Khata = React.lazy(() => import('@/features/khata/Khata'));
const Suppliers = React.lazy(() => import('@/features/suppliers/Suppliers'));
const Expenses = React.lazy(() => import('@/features/expenses/Expenses'));
const Invoices = React.lazy(() => import('@/features/invoices/Invoices'));
const Payments = React.lazy(() => import('@/features/payments/Payments'));
const Reports = React.lazy(() => import('@/features/reports/Reports'));
const Employees = React.lazy(() => import('@/features/employees/Employees'));
const Branches = React.lazy(() => import('@/features/branches/Branches'));
const Notifications = React.lazy(() => import('@/features/notifications/Notifications'));
const Settings = React.lazy(() => import('@/features/settings/Settings'));

function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return <React.Suspense fallback={<PageLoader />}>{children}</React.Suspense>;
}

export const routes: RouteObject[] = [
  {
    path: '/login',
    element: <SuspenseWrapper><LoginPage /></SuspenseWrapper>,
  },
  {
    path: '/',
    element: <SuspenseWrapper><MainLayout /></SuspenseWrapper>,
    children: [
      { index: true, element: <SuspenseWrapper><Dashboard /></SuspenseWrapper> },
      { path: 'pos', element: <SuspenseWrapper><POS /></SuspenseWrapper> },
      { path: 'products', element: <SuspenseWrapper><Products /></SuspenseWrapper> },
      { path: 'inventory', element: <SuspenseWrapper><Inventory /></SuspenseWrapper> },
      { path: 'purchases', element: <SuspenseWrapper><Purchases /></SuspenseWrapper> },
      { path: 'customers', element: <SuspenseWrapper><Customers /></SuspenseWrapper> },
      { path: 'khata', element: <SuspenseWrapper><Khata /></SuspenseWrapper> },
      { path: 'suppliers', element: <SuspenseWrapper><Suppliers /></SuspenseWrapper> },
      { path: 'expenses', element: <SuspenseWrapper><Expenses /></SuspenseWrapper> },
      { path: 'invoices', element: <SuspenseWrapper><Invoices /></SuspenseWrapper> },
      { path: 'payments', element: <SuspenseWrapper><Payments /></SuspenseWrapper> },
      { path: 'reports', element: <SuspenseWrapper><Reports /></SuspenseWrapper> },
      { path: 'employees', element: <SuspenseWrapper><Employees /></SuspenseWrapper> },
      { path: 'branches', element: <SuspenseWrapper><Branches /></SuspenseWrapper> },
      { path: 'notifications', element: <SuspenseWrapper><Notifications /></SuspenseWrapper> },
      { path: 'settings', element: <SuspenseWrapper><Settings /></SuspenseWrapper> },
    ],
  },
];

export { lazyImport };
