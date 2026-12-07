import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { StoreProvider } from './context/StoreContext';
import { CartProvider } from './context/CartContext';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { CustomerLayout } from './components/CustomerLayout';
import { AdminLayout } from './components/AdminLayout';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));

const MenuPage = lazy(() => import('./pages/MenuPage').then((m) => ({ default: m.MenuPage })));
const GalleryPage = lazy(() => import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage })));
const ReservationsPage = lazy(() =>
  import('./pages/ReservationsPage').then((m) => ({ default: m.ReservationsPage }))
);
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const OrderTrackingPage = lazy(() =>
  import('./pages/OrderTrackingPage').then((m) => ({ default: m.OrderTrackingPage }))
);

const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminReservationsPage = lazy(() =>
  import('./pages/admin/AdminReservationsPage').then((m) => ({ default: m.AdminReservationsPage }))
);
const AdminMenuPage = lazy(() =>
  import('./pages/admin/AdminMenuPage').then((m) => ({ default: m.AdminMenuPage }))
);
const AdminCustomersPage = lazy(() =>
  import('./pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage }))
);
const AdminReportsPage = lazy(() =>
  import('./pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);
const AdminWebsiteEditorPage = lazy(() =>
  import('./pages/admin/AdminWebsiteEditorPage').then((m) => ({ default: m.AdminWebsiteEditorPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function RouteFallback() {
  return <div className="min-h-[60vh] bg-[#F5F0E8]" aria-busy="true" />;
}

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-5 py-24 text-center">
      <p className="font-mono text-xs text-[#3B2E26]">404</p>
      <h1 className="font-serif text-4xl font-medium text-[#26201B] mt-2">Page not found</h1>
      <p className="text-sm text-[#6E6359] mt-3">
        The table or page you are looking for does not exist at Brew &amp; Butter.
      </p>
      <Link
        to="/"
        className="mt-7 inline-block bg-[#3B2E26] text-[#F5F0E8] px-6 py-3 text-sm font-medium hover:bg-[#26201B]"
      >
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <StoreProvider>
          <CartProvider>
            <AdminAuthProvider>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Customer-Facing Storefront Routes */}
                  <Route element={<CustomerLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/menu" element={<MenuPage />} />
                    <Route path="/gallery" element={<GalleryPage />} />
                    <Route path="/reservations" element={<ReservationsPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/order-tracking" element={<OrderTrackingPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  {/* Admin Authentication & Protected 8-Module Dashboard */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboardPage />} />
                    <Route path="orders" element={<AdminOrdersPage />} />
                    <Route path="reservations" element={<AdminReservationsPage />} />
                    <Route path="menu" element={<AdminMenuPage />} />
                    <Route path="customers" element={<AdminCustomersPage />} />
                    <Route path="reports" element={<AdminReportsPage />} />
                    <Route path="website-editor" element={<AdminWebsiteEditorPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </AdminAuthProvider>
          </CartProvider>
        </StoreProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
