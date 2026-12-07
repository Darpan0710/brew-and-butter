import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/api';
import { EditorialImage } from '../components/EditorialImage';
import { EDITORIAL_EASE, Reveal, TextMaskReveal } from '../components/Reveal';
import { CroissantLineArt } from '../components/BrandFlourishes';
import {
  AnimatedArrowLeftIcon,
  AnimatedArrowRightIcon,
  AnimatedBagIcon,
  AnimatedMinusIcon,
  AnimatedPlusIcon,
  AnimatedTrashIcon,
} from '../components/AnimatedIcons';

export function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { settings } = useStore();
  const prefersReduced = useReducedMotion();

  const taxRate = settings?.taxRatePercent ?? 5;
  const taxAmount = Math.round((subtotal * taxRate) / 100);
  const total = subtotal + taxAmount;

  return (
    <div className="pb-24">
      <section className="border-b border-[#26201B]/12 bg-[#FAF7F2]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-12 md:py-16">
          <Reveal immediate delay={0.04} y={10}>
            <div className="flex items-center gap-4">
              <p className="text-xs font-medium text-[#9E7B56]">
                Online Order · Café Pickup
              </p>
              <CroissantLineArt className="w-14 h-7 text-[#9E7B56]/70 hidden sm:block" />
            </div>
          </Reveal>
          <TextMaskReveal immediate delay={0.1}>
            <h1 className="font-serif text-4xl md:text-5xl font-medium text-[#26201B] mt-2">
              Your Café <span className="italic">Bag</span>
            </h1>
          </TextMaskReveal>
        </div>
      </section>

      <section className="max-w-[1380px] mx-auto px-5 md:px-10 pt-10">
        {items.length === 0 ? (
          <Reveal immediate delay={0.14} y={16}>
            <div className="bg-[#FAF7F2] border border-[#26201B]/12 py-20 px-6 text-center max-w-xl mx-auto">
              <AnimatedBagIcon className="w-10 h-10 text-[#6E6359]/50 mx-auto mb-4" />
              <h2 className="font-serif text-2xl text-[#26201B]">Your bag is currently empty</h2>
              <p className="text-sm text-[#6E6359] mt-2">
                Browse our 100% vegetarian &amp; eggless coffees, croissants, sourdough sandwiches, and desserts.
              </p>
              <Link
                to="/menu"
                className="mt-7 inline-flex items-center gap-2 bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] px-6 py-3 text-sm font-medium transition-colors"
              >
                Explore Menu
                <AnimatedArrowRightIcon className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <Reveal immediate delay={0.12} y={16} className="lg:col-span-8 bg-[#FAF7F2] border border-[#26201B]/12">
              <div className="px-6 py-4 border-b border-[#26201B]/10 flex items-center justify-between text-xs text-[#6E6359]">
                <span className="tabular-nums">{items.reduce((s, i) => s + i.quantity, 0)} item(s) in bag</span>
                <button
                  type="button"
                  onClick={clearCart}
                  className="hover:text-[#8C3B32] underline underline-offset-4"
                >
                  Clear bag
                </button>
              </div>

              <ul className="divide-y divide-[#26201B]/10">
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.li
                      key={item.cartItemKey}
                      layout={!prefersReduced}
                      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -24, height: 0 }}
                      transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
                      className="p-6 flex flex-col sm:flex-row gap-5 overflow-hidden"
                    >
                      <EditorialImage
                        src={item.image}
                        alt={item.name}
                        aspectClassName="w-full sm:w-28 h-40 sm:h-28 shrink-0"
                      />
                      <div className="flex-1 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h2 className="font-serif text-xl font-medium text-[#26201B]">
                              {item.name}
                            </h2>
                            <p className="font-mono text-xs text-[#6E6359] tabular-nums mt-0.5">
                              {formatINR(item.unitPrice)} each
                            </p>
                            {item.selectedCustomizations.length > 0 && (
                              <p className="text-xs text-[#6E6359] mt-2 leading-relaxed">
                                {item.selectedCustomizations
                                  .map((c) =>
                                    c.priceDelta > 0
                                      ? `${c.optionLabel} (+${formatINR(c.priceDelta)})`
                                      : c.optionLabel
                                  )
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                          <span className="font-mono text-base font-medium tabular-nums text-[#3B2E26] shrink-0">
                            {formatINR(item.unitPrice * item.quantity)}
                          </span>
                        </div>

                        <div className="mt-4 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#26201B]/20 bg-[#F5F0E8]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cartItemKey, -1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="w-9 h-9 flex items-center justify-center hover:bg-[#EBE4D8]"
                            >
                              <AnimatedMinusIcon className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-10 text-center font-mono text-sm tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cartItemKey, 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="w-9 h-9 flex items-center justify-center hover:bg-[#EBE4D8]"
                            >
                              <AnimatedPlusIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.cartItemKey)}
                            className="inline-flex items-center gap-1.5 text-xs text-[#6E6359] hover:text-[#8C3B32]"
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

              <div className="px-6 py-4 border-t border-[#26201B]/10">
                <Link
                  to="/menu"
                  className="bb-editorial-link inline-flex items-center gap-2 text-sm text-[#3B2E26]"
                >
                  <AnimatedArrowLeftIcon className="w-4 h-4" />
                  Continue browsing menu
                </Link>
              </div>
            </Reveal>

            {/* Order Summary */}
            <Reveal immediate delay={0.2} y={16} className="lg:col-span-4 lg:sticky lg:top-24">
              <aside className="bg-[#FAF7F2] border border-[#26201B]/12 p-7 space-y-5">
                <h2 className="font-serif text-2xl font-medium text-[#26201B]">Order Summary</h2>
                <div className="space-y-2.5 text-sm border-b border-[#26201B]/10 pb-5">
                  <div className="flex justify-between text-[#6E6359]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#6E6359]">
                    <span>GST ({taxRate}%)</span>
                    <span className="font-mono tabular-nums">{formatINR(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-[#6E6359]">
                    <span>Fulfilment</span>
                    <span className="text-xs">
                      {settings?.deliveryEnabled ? 'Pickup or Delivery at checkout' : 'Café Pickup (Free)'}
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="font-medium text-[#26201B]">Estimated Total</span>
                  <span className="font-mono text-xl font-medium tabular-nums text-[#3B2E26]">
                    {formatINR(total)}
                  </span>
                </div>
                <p className="text-xs text-[#6E6359] leading-relaxed">
                  Estimated preparation time is approximately {settings?.prepTimeMinutes || 20} minutes from confirmation. No account sign-up required.
                </p>
                <Link
                  to="/checkout"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] py-3.5 px-6 text-sm font-medium transition-colors"
                >
                  Proceed to Checkout
                  <AnimatedArrowRightIcon className="w-4 h-4" />
                </Link>
              </aside>
            </Reveal>
          </div>
        )}
      </section>
    </div>
  );
}
