import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { CartDrawer } from './CartDrawer';
import { OfflineIndicator, PWAInstallButton } from './PWAWidgets';
import { EDITORIAL_EASE, Reveal, ScrollProgressRule } from './Reveal';
import { BistroHouseSeal } from './BrandFlourishes';
import { AnimatedBagIcon, AnimatedCloseIcon, AnimatedMenuToggleIcon } from './AnimatedIcons';

const LEFT_LINKS = [
  { to: '/menu', label: 'Menu' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/reservations', label: 'Reservations' },
];

const ALL_NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/menu', label: 'Menu' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/reservations', label: 'Reservations' },
  { to: '/order-tracking', label: 'Track Order' },
];

export function CustomerLayout() {
  const { itemCount, setDrawerOpen } = useCart();
  const { siteContent, settings } = useStore();
  const location = useLocation();
  const prefersReduced = useReducedMotion();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const lastScrollY = useRef(0);

  const isHome = location.pathname === '/';
  const isTransparentMode = isHome && !isScrolled && !mobileMenuOpen;

  // Transparent over Home hero -> Frosted warm oat-linen bar on scroll
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        setIsScrolled(currentY > 48);

        if (currentY < 120) {
          setNavVisible(true);
        } else if (currentY > lastScrollY.current + 14) {
          setNavVisible(false);
        } else if (currentY < lastScrollY.current - 12) {
          setNavVisible(true);
        }
        lastScrollY.current = currentY;
        ticking = false;
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setIsScrolled(false);
    setNavVisible(true);
    lastScrollY.current = 0;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  const showPromo =
    !isHome &&
    siteContent?.promoBannerEnabled &&
    !promoDismissed &&
    Boolean(siteContent.promoBannerText);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F0E8] text-[#26201B] overflow-x-clip">
      {/* La Liste-inspired Fixed Transparent-to-Frosted Editorial Header */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-[transform,background-color,border-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          navVisible ? 'translate-y-0' : '-translate-y-full'
        } ${
          isTransparentMode
            ? 'bg-gradient-to-b from-[#1E1916]/60 via-[#1E1916]/25 to-transparent text-[#FAF7F2] border-b border-[#FAF7F2]/14'
            : 'bg-[#F5F0E8]/92 backdrop-blur-md text-[#26201B] border-b border-[#26201B]/10'
        }`}
      >
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 h-16 md:h-[76px] grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Left Zone: Mobile Menu Trigger + Desktop Editorial Links */}
          <div className="flex items-center gap-6 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className={`lg:hidden p-2 -ml-2 transition-colors ${
                isTransparentMode
                  ? 'text-[#FAF7F2] hover:text-[#DFCCB1]'
                  : 'text-[#26201B] hover:text-[#9E7B56]'
              }`}
            >
              <AnimatedMenuToggleIcon open={mobileMenuOpen} className="w-5 h-5" />
            </button>

            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-7 text-[13px] font-semibold tracking-[0.02em]"
            >
              {LEFT_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                      isTransparentMode
                        ? isActive
                          ? 'text-[#FAF7F2]'
                          : 'text-[#FAF7F2]/80 hover:text-[#FAF7F2]'
                        : isActive
                          ? 'text-[#26201B]'
                          : 'text-[#6E6359] hover:text-[#26201B]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{link.label}</span>
                      {isActive && (
                        <motion.span
                          layoutId="primaryNavUnderline"
                          transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                          className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] ${
                            isTransparentMode ? 'bg-[#DFCCB1]' : 'bg-[#9E7B56]'
                          }`}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Center Zone: Iconic Centered Serif Wordmark (La Liste signature) */}
          <Link
            to="/"
            className="font-serif text-xl sm:text-2xl font-bold tracking-[0.02em] whitespace-nowrap justify-self-center transition-colors"
          >
            {settings?.cafeName || 'Brew & Butter'}
          </Link>

          {/* Right Zone: Quiet Editorial Track Link + Tactile Bag Action */}
          <div className="flex items-center justify-end gap-5 sm:gap-6 shrink-0">
            <NavLink
              to="/order-tracking"
              className={({ isActive }) =>
                `hidden lg:inline-block relative py-1 text-[13px] font-semibold tracking-[0.02em] whitespace-nowrap transition-colors ${
                  isTransparentMode
                    ? isActive
                      ? 'text-[#FAF7F2]'
                      : 'text-[#FAF7F2]/80 hover:text-[#FAF7F2]'
                    : isActive
                      ? 'text-[#26201B]'
                      : 'text-[#6E6359] hover:text-[#26201B]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>Track Order</span>
                  {isActive && (
                    <motion.span
                      layoutId="primaryNavUnderline"
                      transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                      className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] ${
                        isTransparentMode ? 'bg-[#DFCCB1]' : 'bg-[#9E7B56]'
                      }`}
                    />
                  )}
                </>
              )}
            </NavLink>

            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.96 }}
              onClick={() => setDrawerOpen(true)}
              aria-label="Open shopping bag"
              className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-[13px] font-semibold transition-all whitespace-nowrap shrink-0 border ${
                isTransparentMode
                  ? 'border-[#FAF7F2]/35 bg-[#FAF7F2]/10 backdrop-blur-sm text-[#FAF7F2] hover:bg-[#FAF7F2] hover:text-[#26201B]'
                  : 'border-[#26201B]/20 bg-transparent text-[#26201B] hover:bg-[#3B2E26] hover:text-[#FAF7F2] hover:border-[#3B2E26]'
              }`}
            >
              <AnimatedBagIcon count={itemCount} className="w-4 h-4" />
              <span className="hidden sm:inline">Bag</span>
              {itemCount > 0 && (
                <span className="font-mono font-bold tabular-nums text-xs">({itemCount})</span>
              )}
            </motion.button>
          </div>
        </div>

        {/* Animated Editorial Mobile / Tablet Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              aria-label="Mobile navigation"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
              className="lg:hidden border-t border-[#26201B]/10 bg-[#FAF7F2]/98 backdrop-blur-md text-[#26201B] px-6 py-6 space-y-1 shadow-sm"
            >
              {ALL_NAV_LINKS.map((link, idx) => (
                <motion.div
                  key={link.to}
                  initial={prefersReduced ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.035, ease: EDITORIAL_EASE }}
                >
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `block py-3.5 font-serif text-xl border-b border-[#26201B]/8 last:border-b-0 ${
                        isActive ? 'text-[#9E7B56] italic' : 'text-[#26201B]'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                </motion.div>
              ))}
              <div className="pt-5 flex items-center justify-between gap-3">
                <Link to="/admin/login" className="text-xs text-[#6E6359] underline underline-offset-4">
                  Staff Admin Portal
                </Link>
                <PWAInstallButton compact />
              </div>
            </motion.nav>
          )}
        </AnimatePresence>

        {!isTransparentMode && <ScrollProgressRule />}
      </header>

      {/* Main page content: starts at 0 on Home (under transparent header), offset cleanly on inner pages */}
      <main className={`flex-1 ${isHome ? '' : 'pt-16 md:pt-[76px]'}`}>
        {showPromo && (
          <div className="bg-[#3B2E26] text-[#F5F0E8] text-xs px-4 py-2 flex items-center justify-center relative">
            <p className="text-center pr-6 truncate max-w-4xl">{siteContent.promoBannerText}</p>
            <button
              type="button"
              onClick={() => setPromoDismissed(true)}
              aria-label="Dismiss announcement"
              className="absolute right-3 p-1 text-[#F5F0E8]/75 hover:text-[#F5F0E8]"
            >
              <AnimatedCloseIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <motion.div
          key={location.pathname}
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
        >
          <Outlet />
        </motion.div>
      </main>

      {/* Warm Deep-Roast Editorial Footer */}
      <footer className="bg-[#1E1916] text-[#F5F0E8] border-t border-[#26201B]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-16 md:py-20">
          <Reveal>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-[#F5F0E8]/14">
              <div className="md:col-span-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link to="/" className="font-serif text-3xl font-bold tracking-tight text-[#FAF7F2]">
                      {settings?.cafeName || 'Brew & Butter'}
                    </Link>
                    <p className="text-sm text-[#F5F0E8]/72 max-w-md leading-relaxed mt-3">
                      {siteContent?.footerTagline ||
                        'Crafted daily with cultured butter, single-origin beans, and zero eggs.'}
                    </p>
                  </div>
                  <BistroHouseSeal className="w-16 h-16 text-[#C8AE8C]/75 hidden sm:block shrink-0" />
                </div>
                <p className="text-xs text-[#C8AE8C]">
                  100% Vegetarian · 100% Eggless Bakery &amp; Kitchen
                </p>
                <div className="pt-2">
                  <PWAInstallButton compact />
                </div>
              </div>

              <div className="md:col-span-3 space-y-3">
                <h3 className="font-serif text-base font-medium text-[#C8AE8C]">Explore</h3>
                <ul className="space-y-2.5 text-sm text-[#F5F0E8]/82">
                  <li>
                    <Link to="/menu" className="bb-editorial-link hover:text-[#DFCCB1] transition-colors">
                      Complete Menu
                    </Link>
                  </li>
                  <li>
                    <Link to="/gallery" className="bb-editorial-link hover:text-[#DFCCB1] transition-colors">
                      Café Gallery
                    </Link>
                  </li>
                  <li>
                    <Link to="/reservations" className="bb-editorial-link hover:text-[#DFCCB1] transition-colors">
                      Reserve a Table
                    </Link>
                  </li>
                  <li>
                    <Link to="/cart" className="bb-editorial-link hover:text-[#DFCCB1] transition-colors">
                      Your Bag &amp; Checkout
                    </Link>
                  </li>
                  <li>
                    <Link to="/order-tracking" className="bb-editorial-link hover:text-[#DFCCB1] transition-colors">
                      Order Tracking
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-4 space-y-3">
                <h3 className="font-serif text-base font-medium text-[#C8AE8C]">
                  Visit Satellite Café
                </h3>
                <p className="text-sm text-[#F5F0E8]/82 leading-relaxed">
                  {settings?.address || '24, Sunrise Avenue, Satellite, Ahmedabad, Gujarat, India'}
                </p>
                <p className="text-sm text-[#F5F0E8]/85 font-mono font-semibold tabular-nums">
                  Tel: {settings?.phone || '1234567890'}
                </p>
                <div className="text-xs text-[#F5F0E8]/62 space-y-1 pt-1">
                  <p>{settings?.openingHours.weekdays || 'Mon – Fri: 8:00 AM – 10:30 PM'}</p>
                  <p>{settings?.openingHours.weekends || 'Sat – Sun: 8:00 AM – 11:30 PM'}</p>
                </div>
              </div>
            </div>
          </Reveal>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5F0E8]/58">
            <p className="max-w-2xl leading-relaxed">
              © {new Date().getFullYear()} {settings?.cafeName || 'Brew & Butter'}.{' '}
              {siteContent?.footerNote ||
                'Fictional demonstration café storefront. All records and transactions are demo data.'}
            </p>
            <Link
              to="/admin/login"
              className="text-[#F5F0E8]/80 hover:text-[#DFCCB1] underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Admin Dashboard
            </Link>
          </div>
        </div>
      </footer>

      <CartDrawer />
      <OfflineIndicator />
    </div>
  );
}
