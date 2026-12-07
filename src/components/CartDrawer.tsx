import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../lib/api';
import { getLastOrder } from '../lib/lastOrder';
import { EditorialImage } from './EditorialImage';
import { EDITORIAL_EASE } from './Reveal';
import {
  AnimatedArrowRightIcon,
  AnimatedBagIcon,
  AnimatedCloseIcon,
  AnimatedMinusIcon,
  AnimatedPlusIcon,
  AnimatedRefreshIcon,
  AnimatedTrashIcon,
} from './AnimatedIcons';

export function CartDrawer() {
  const { items, subtotal, drawerOpen, setDrawerOpen, addToCart, updateQuantity, removeItem } =
    useCart();
  const { settings, menuItems } = useStore();
  const { showToast } = useToast();
  const prefersReduced = useReducedMotion();

  const lastOrder = useMemo(() => (drawerOpen ? getLastOrder() : null), [drawerOpen]);
  const reorderableItems = useMemo(() => {
    if (!lastOrder || menuItems.length === 0) return [];
    const map = new Map(menuItems.map((m) => [m.id, m]));
    return lastOrder.items
      .map((entry) => {
        const live = map.get(entry.menuItemId);
        return live && live.available ? { live, entry } : null;
      })
      .filter((x): x is { live: (typeof menuItems)[number]; entry: (typeof lastOrder.items)[number] } =>
        Boolean(x)
      );
  }, [lastOrder, menuItems]);

  const handleReorderLast = () => {
    if (!lastOrder || reorderableItems.length === 0) return;
    let count = 0;
    for (const { live, entry } of reorderableItems) {
      addToCart(live, entry.quantity, entry.selectedCustomizations);
      count += entry.quantity;
    }
    showToast(`Restored ${count} item${count === 1 ? '' : 's'} from ${lastOrder.orderNumber}.`);
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, setDrawerOpen]);

  const taxRate = settings?.taxRatePercent ?? 5;
  const taxAmount = Math.round((subtotal * taxRate) / 100);
  const estimatedTotal = subtotal + taxAmount;

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[105] bg-[#26201B]/50 flex justify-end"
          onClick={() => setDrawerOpen(false)}
        >
          <motion.aside
            initial={prefersReduced ? { opacity: 1 } : { x: '100%' }}
            animate={{ x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            aria-label="Shopping bag"
            className="w-full max-w-md bg-[#FAF7F2] h-full flex flex-col border-l border-[#26201B]/15"
          >
            <div className="px-5 sm:px-6 py-5 border-b border-[#26201B]/12 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#26201B]">Your Café Bag</h2>
                <p className="text-xs text-[#6E6359] mt-0.5">
                  100% Vegetarian &amp; Eggless · Freshly Prepared
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close bag"
                className="p-2 text-[#6E6359] hover:text-[#26201B] transition-colors"
              >
                <AnimatedCloseIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <AnimatedBagIcon className="w-9 h-9 text-[#6E6359]/55 mb-4" />
                  <p className="font-serif font-bold text-lg text-[#26201B]">Your bag is empty</p>
                  <p className="text-sm text-[#6E6359] mt-1.5 max-w-xs">
                    Explore our espresso pours, laminated eggless croissants, and warm sourdough melts.
                  </p>
                  <div className="mt-6 flex flex-col items-center gap-2.5 w-full max-w-[230px]">
                    <Link
                      to="/menu"
                      onClick={() => setDrawerOpen(false)}
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#3B2E26] text-[#F5F0E8] px-5 py-2.5 text-sm font-semibold hover:bg-[#26201B] transition-colors"
                    >
                      Explore Menu
                      <AnimatedArrowRightIcon className="w-4 h-4" />
                    </Link>
                    {lastOrder && reorderableItems.length > 0 && (
                      <button
                        type="button"
                        onClick={handleReorderLast}
                        className="w-full inline-flex items-center justify-center gap-2 border border-[#26201B]/25 text-[#26201B] hover:bg-[#EBE4D8] px-4 py-2.5 text-xs font-semibold transition-colors"
                      >
                        <AnimatedRefreshIcon className="w-3.5 h-3.5" />
                        Reorder {lastOrder.orderNumber}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-[#26201B]/10">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.cartItemKey}
                        layout={!prefersReduced}
                        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 24, height: 0 }}
                        transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                        className="py-4 first:pt-0 flex gap-4 overflow-hidden"
                      >
                        <EditorialImage
                          src={item.image}
                          alt={item.name}
                          aspectClassName="w-20 h-20 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-serif text-base font-bold text-[#26201B] leading-snug">
                              {item.name}
                            </h3>
                            <span className="font-mono font-bold text-sm tabular-nums text-[#26201B] shrink-0">
                              {formatINR(item.unitPrice * item.quantity)}
                            </span>
                          </div>

                          {item.selectedCustomizations.length > 0 && (
                            <p className="text-xs text-[#6E6359] mt-1 leading-relaxed">
                              {item.selectedCustomizations
                                .map((c) =>
                                  c.priceDelta > 0
                                    ? `${c.optionLabel} (+${formatINR(c.priceDelta)})`
                                    : c.optionLabel
                                )
                                .join(' · ')}
                            </p>
                          )}

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#26201B]/15 bg-[#F5F0E8]">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.cartItemKey, -1)}
                                aria-label={`Decrease quantity of ${item.name}`}
                                className="w-8 h-8 flex items-center justify-center hover:bg-[#EBE4D8]"
                              >
                                <AnimatedMinusIcon className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-8 text-center font-mono text-xs tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.cartItemKey, 1)}
                                aria-label={`Increase quantity of ${item.name}`}
                                className="w-8 h-8 flex items-center justify-center hover:bg-[#EBE4D8]"
                              >
                                <AnimatedPlusIcon className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item.cartItemKey)}
                              aria-label={`Remove ${item.name}`}
                              className="text-xs text-[#6E6359] hover:text-[#8C3B32] inline-flex items-center gap-1 transition-colors"
                            >
                              <AnimatedTrashIcon className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="px-5 sm:px-6 py-5 border-t border-[#26201B]/12 bg-[#F5F0E8] space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#6E6359]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#6E6359]">
                    <span>GST ({taxRate}%)</span>
                    <span className="font-mono tabular-nums">{formatINR(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#26201B] pt-2 border-t border-[#26201B]/10">
                    <span>Estimated Total</span>
                    <span className="font-mono font-bold tabular-nums text-base">{formatINR(estimatedTotal)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/cart"
                    onClick={() => setDrawerOpen(false)}
                    className="border border-[#26201B]/25 text-[#26201B] hover:bg-[#EBE4D8] py-3 px-4 text-sm font-medium text-center transition-colors whitespace-nowrap"
                  >
                    View Bag
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setDrawerOpen(false)}
                    className="bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] py-3 px-4 text-sm font-medium text-center transition-colors whitespace-nowrap"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
