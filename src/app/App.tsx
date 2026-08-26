import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/app/store/auth';
import { useAppStore } from '@/app/store/app';
import React from 'react';

// Lazy-loaded pages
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

function Suspense({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense
      fallback={
        <div className="flex h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent" />
        </div>
      }
    >
      {children}
    </React.Suspense>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, checkAuth } = useAuthStore();
  const setTheme = useAppStore((s) => s.setTheme);
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    setTheme(theme);
  }, []);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
          <span className="text-sm text-muted">Loading BizFlow ERP...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore();
  if (isLoading) return null;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Suspense>
                <LoginPage />
              </Suspense>
            </PublicRoute>
          }
        />
        <Route
          path="/*"
          element={
            <AuthGuard>
              <Suspense>
                <MainLayout />
              </Suspense>
            </AuthGuard>
          }
        >
          <Route index element={<Suspense><Dashboard /></Suspense>} />
          <Route path="pos" element={<Suspense><POS /></Suspense>} />
          <Route path="products" element={<Suspense><Products /></Suspense>} />
          <Route path="inventory" element={<Suspense><Inventory /></Suspense>} />
          <Route path="purchases" element={<Suspense><Purchases /></Suspense>} />
          <Route path="customers" element={<Suspense><Customers /></Suspense>} />
          <Route path="khata" element={<Suspense><Khata /></Suspense>} />
          <Route path="suppliers" element={<Suspense><Suppliers /></Suspense>} />
          <Route path="expenses" element={<Suspense><Expenses /></Suspense>} />
          <Route path="invoices" element={<Suspense><Invoices /></Suspense>} />
          <Route path="payments" element={<Suspense><Payments /></Suspense>} />
          <Route path="reports" element={<Suspense><Reports /></Suspense>} />
          <Route path="employees" element={<Suspense><Employees /></Suspense>} />
          <Route path="branches" element={<Suspense><Branches /></Suspense>} />
          <Route path="notifications" element={<Suspense><Notifications /></Suspense>} />
          <Route path="settings" element={<Suspense><Settings /></Suspense>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
