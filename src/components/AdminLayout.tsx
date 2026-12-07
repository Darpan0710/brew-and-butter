import React, { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useToast } from '../context/ToastContext';
import { EDITORIAL_EASE } from './Reveal';
import {
  AnimatedArrowUpRightIcon,
  AnimatedBagIcon,
  AnimatedBarChartIcon,
  AnimatedCalendarIcon,
  AnimatedCloseIcon,
  AnimatedCoffeeIcon,
  AnimatedDashboardIcon,
  AnimatedLogOutIcon,
  AnimatedMenuIcon,
  AnimatedPaletteIcon,
  AnimatedSettingsIcon,
  AnimatedUsersIcon,
} from './AnimatedIcons';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: AnimatedDashboardIcon, end: true },
  { to: '/admin/orders', label: 'Orders', icon: AnimatedBagIcon, end: false },
  { to: '/admin/reservations', label: 'Reservations', icon: AnimatedCalendarIcon, end: false },
  { to: '/admin/menu', label: 'Menu Management', icon: AnimatedCoffeeIcon, end: false },
  { to: '/admin/customers', label: 'Customers', icon: AnimatedUsersIcon, end: false },
  { to: '/admin/reports', label: 'Reports', icon: AnimatedBarChartIcon, end: false },
  { to: '/admin/website-editor', label: 'Website Editor', icon: AnimatedPaletteIcon, end: false },
  { to: '/admin/settings', label: 'Settings', icon: AnimatedSettingsIcon, end: false },
];

export function AdminLayout() {
  const { admin, isAuthenticated, initializing, logout } = useAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReduced = useReducedMotion();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (initializing) {
    return <div className="min-h-screen bg-[#F5F0E8]" aria-busy="true" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const currentNav =
    ADMIN_NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to))) ||
    ADMIN_NAV[0];

  const handleLogout = async () => {
    await logout();
    showToast('Signed out of Admin Dashboard.', 'info');
    navigate('/admin/login', { replace: true });
  };

  const renderSidebar = (idPrefix: string) => (
    <div className="flex flex-col h-full bg-[#26201B] text-[#F5F0E8]">
      <div className="px-6 py-5 border-b border-[#F5F0E8]/12 flex items-center justify-between">
        <div>
          <span className="font-serif text-xl font-medium tracking-tight block">
            Brew &amp; Butter
          </span>
          <span className="text-[11px] text-[#C8AE8C]">Admin Operations</span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1 text-[#F5F0E8]/70 hover:text-[#F5F0E8]"
        >
          <AnimatedCloseIcon className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Admin modules" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `relative flex items-center gap-3 px-3.5 py-2.5 text-sm transition-colors whitespace-nowrap z-10 ${
                  isActive
                    ? 'text-[#F5F0E8] font-medium'
                    : 'text-[#F5F0E8]/75 hover:bg-[#F5F0E8]/8 hover:text-[#F5F0E8]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId={`adminActiveNav-${idPrefix}`}
                      transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
                      className="absolute inset-0 bg-[#3B2E26] -z-10"
                    />
                  )}
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#F5F0E8]/12 space-y-2.5 text-xs">
        <div className="px-2 pb-1">
          <p className="font-medium text-[#F5F0E8] truncate">{admin?.name}</p>
          <p className="text-[#F5F0E8]/60 truncate font-mono text-[11px]">{admin?.email}</p>
        </div>
        <Link
          to="/"
          className="flex items-center justify-between px-3 py-2 border border-[#F5F0E8]/18 text-[#F5F0E8]/85 hover:bg-[#F5F0E8]/8 transition-colors"
        >
          <span>View Customer Website</span>
          <AnimatedArrowUpRightIcon className="w-3.5 h-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[#F5F0E8]/10 hover:bg-[#8C3B32] text-[#F5F0E8] transition-colors"
        >
          <AnimatedLogOutIcon className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#26201B] flex overflow-x-clip">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebar('desktop')}
      </aside>

      {/* Animated Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] bg-[#26201B]/60 lg:hidden flex"
            onClick={() => setSidebarOpen(false)}
          >
            <motion.div
              initial={prefersReduced ? { opacity: 1 } : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { x: '-100%' }}
              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
              className="w-64 max-w-[82vw] h-full"
              onClick={(e) => e.stopPropagation()}
            >
              {renderSidebar('mobile')}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-[#FAF7F2] border-b border-[#26201B]/12 px-4 sm:px-5 md:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 border border-[#26201B]/15 text-[#26201B]"
            >
              <AnimatedMenuIcon className="w-4 h-4" />
            </button>
            <div className="text-sm text-[#6E6359] truncate">
              <span>Admin</span>
              <span className="mx-2">/</span>
              <span className="font-medium text-[#26201B]">{currentNav.label}</span>
            </div>
          </div>

          <Link
            to="/"
            className="text-xs font-medium text-[#3B2E26] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Open Storefront
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-5 md:p-8 max-w-[1440px] w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: EDITORIAL_EASE }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
