import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { api, formatINR } from '../lib/api';
import type { Order, OrderStatus } from '../types';
import { EDITORIAL_EASE, Reveal, TextMaskReveal } from '../components/Reveal';
import { CoffeeSprigIllustration } from '../components/BrandFlourishes';
import {
  AnimatedCheckIcon,
  AnimatedClockIcon,
  AnimatedLockIcon,
  AnimatedRefreshIcon,
  AnimatedSearchIcon,
} from '../components/AnimatedIcons';

const PICKUP_STEPS: OrderStatus[] = [
  'New order',
  'Accepted',
  'Preparing',
  'Ready for pickup',
  'Completed',
];

const DELIVERY_STEPS: OrderStatus[] = [
  'New order',
  'Accepted',
  'Preparing',
  'Out for delivery',
  'Completed',
];

const TERMINAL_EXCEPTIONS: OrderStatus[] = ['Rejected', 'Cancelled', 'Refunded', 'Pending payment'];

export function OrderTrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prefersReduced = useReducedMotion();

  const performLookup = useCallback(async (ordNum: string, tok: string) => {
    if (!ordNum.trim() || !tok.trim()) {
      setError('Please enter both your Order Number and Secure Lookup Token.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.trackOrder(ordNum.trim(), tok.trim());
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const qOrder = searchParams.get('order');
    const qToken = searchParams.get('token');
    if (qOrder && qToken) {
      setOrderNumber(qOrder);
      setToken(qToken);
      performLookup(qOrder, qToken);
    }
  }, [searchParams, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams({ order: orderNumber.trim(), token: token.trim() }, { replace: true });
    performLookup(orderNumber, token);
  };

  const steps = order?.fulfilmentType === 'delivery' ? DELIVERY_STEPS : PICKUP_STEPS;
  const activeStepIdx = order ? steps.indexOf(order.status) : -1;
  const isExceptionStatus = order ? TERMINAL_EXCEPTIONS.includes(order.status) : false;

  return (
    <div className="pb-24">
      <section className="border-b border-[#26201B]/12 bg-[#FAF7F2]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-10 md:py-14">
          <Reveal immediate delay={0.04} y={10}>
            <div className="flex items-center gap-4">
              <p className="text-xs font-medium text-[#9E7B56]">
                Private Secure Order Lookup
              </p>
              <CoffeeSprigIllustration className="w-16 h-8 text-[#9E7B56]/70 hidden sm:block" />
            </div>
          </Reveal>
          <TextMaskReveal immediate delay={0.1}>
            <h1 className="font-serif text-4xl md:text-5xl font-medium text-[#26201B] mt-2">
              Track Your <span className="italic">Order</span>
            </h1>
          </TextMaskReveal>
          <Reveal immediate delay={0.2} y={14}>
            <p className="mt-4 text-base text-[#6E6359] max-w-2xl leading-relaxed">
              Enter your Order Number and Secure Lookup Token from your confirmation screen to view real-time kitchen status. Other customers&apos; orders are never exposed.
            </p>
          </Reveal>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-5 md:px-10 pt-10 space-y-8">
        <Reveal immediate delay={0.14} y={16}>
          <form
            onSubmit={handleSubmit}
            className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 md:p-8 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="trk-num" className="block text-xs font-medium text-[#26201B] mb-1.5">
                  Order Number *
                </label>
                <input
                  id="trk-num"
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g. BB-2601"
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm font-mono uppercase focus:border-[#3B2E26] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="trk-tok" className="block text-xs font-medium text-[#26201B] mb-1.5">
                  Secure Lookup Token *
                </label>
                <input
                  id="trk-tok"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Token from your order receipt"
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm font-mono focus:border-[#3B2E26] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => {
                  setOrderNumber('BB-2601');
                  setToken('demo8f3a91c2b4e7');
                  setSearchParams({ order: 'BB-2601', token: 'demo8f3a91c2b4e7' }, { replace: true });
                  performLookup('BB-2601', 'demo8f3a91c2b4e7');
                }}
                className="text-xs text-[#3B2E26] hover:underline underline-offset-4 text-left"
              >
                Try sample demo order (BB-2601)
              </button>

              <motion.button
                type="submit"
                whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] px-6 py-3 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <AnimatedSearchIcon className="w-4 h-4" />
                {loading ? 'Looking up...' : 'Check Order Status'}
              </motion.button>
            </div>
          </form>
        </Reveal>

        {error && (
          <Reveal immediate y={10}>
            <div role="alert" className="p-4 bg-[#2C1615] text-[#FAF7F2] text-sm">
              {error}
            </div>
          </Reveal>
        )}

        <AnimatePresence mode="wait">
          {order && (
            <motion.div
              key={order.id}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.48, ease: EDITORIAL_EASE }}
              className="bg-[#FAF7F2] border border-[#26201B]/15 p-6 md:p-9 space-y-8"
            >
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#26201B]/12">
                <div>
                  <p className="text-xs text-[#6E6359] flex items-center gap-1.5">
                    <AnimatedLockIcon className="w-3.5 h-3.5 text-[#3B2E26]" />
                    Verified Order · {order.fulfilmentType === 'pickup' ? 'Café Pickup' : 'Delivery'}
                    {order.isSeeded && ' · Sample Demo Record'}
                  </p>
                  <h2 className="font-serif text-3xl font-medium text-[#26201B] mt-1 font-mono tabular-nums">
                    {order.orderNumber}
                  </h2>
                  <p className="text-xs text-[#6E6359] mt-1">
                    Placed {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}
                  </p>
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                  <span className="text-sm font-semibold text-[#3B2E26]">
                    Status: {order.status}
                  </span>
                  <span className="text-xs text-[#6E6359]">
                    Payment: <strong className="text-[#26201B]">{order.paymentStatus}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => performLookup(order.orderNumber, order.lookupToken)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#3B2E26] hover:underline underline-offset-4 mt-1"
                  >
                    <AnimatedRefreshIcon spinning={loading} className="w-3.5 h-3.5" />
                    Refresh live status
                  </button>
                </div>
              </div>

              {/* Step Progress Tracker with Choreographed Staggered Entry */}
              {isExceptionStatus ? (
                <div className="p-5 bg-[#EBE4D8] border border-[#26201B]/15">
                  <p className="font-serif text-xl text-[#26201B]">Order Status: {order.status}</p>
                  <p className="text-sm text-[#6E6359] mt-1">
                    {order.status === 'Refunded'
                      ? 'A simulated demo refund has been recorded by café staff for this order.'
                      : order.status === 'Rejected'
                        ? 'This order could not be accepted by the kitchen. Please contact the café desk.'
                        : 'This order was cancelled.'}
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-xs font-medium text-[#6E6359] mb-4">Fulfilment Progress</p>
                  <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    {steps.map((step, idx) => {
                      const done = activeStepIdx >= idx;
                      const current = activeStepIdx === idx;
                      return (
                        <motion.li
                          key={step}
                          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.42,
                            delay: idx * 0.07,
                            ease: EDITORIAL_EASE,
                          }}
                          className={`p-3.5 border transition-colors ${
                            current
                              ? 'border-[#3B2E26] bg-[#3B2E26] text-[#F5F0E8]'
                              : done
                                ? 'border-[#3B2E26]/35 bg-[#3B2E26]/10 text-[#26201B]'
                                : 'border-[#26201B]/12 bg-[#F5F0E8] text-[#6E6359]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-mono tabular-nums">0{idx + 1}</span>
                            {done && <AnimatedCheckIcon className="w-3.5 h-3.5" />}
                          </div>
                          <p className="text-xs font-medium leading-snug">{step}</p>
                        </motion.li>
                      );
                    })}
                  </ol>
                </div>
              )}

              {/* Fulfilment & Items */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-2">
                <div className="md:col-span-7">
                  <h3 className="font-serif text-xl font-medium text-[#26201B] mb-3">Items Ordered</h3>
                  <ul className="divide-y divide-[#26201B]/10 text-sm">
                    {order.items.map((item, idx) => (
                      <li key={`${item.menuItemId}-${idx}`} className="py-3 first:pt-0 flex justify-between gap-4">
                        <div>
                          <p className="text-[#26201B]">
                            <span className="font-mono tabular-nums">{item.quantity}×</span> {item.name}
                          </p>
                          {item.selectedCustomizations.length > 0 && (
                            <p className="text-xs text-[#6E6359] mt-0.5">
                              {item.selectedCustomizations.map((c) => c.optionLabel).join(' · ')}
                            </p>
                          )}
                        </div>
                        <span className="font-mono tabular-nums text-[#26201B] shrink-0">
                          {formatINR(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 pt-3 border-t border-[#26201B]/12 space-y-1 text-sm">
                    <div className="flex justify-between text-[#6E6359]">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">{formatINR(order.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-[#6E6359]">
                      <span>GST</span>
                      <span className="font-mono tabular-nums">{formatINR(order.taxAmount)}</span>
                    </div>
                    {order.deliveryFee > 0 && (
                      <div className="flex justify-between text-[#6E6359]">
                        <span>Delivery ({order.deliveryArea})</span>
                        <span className="font-mono tabular-nums">{formatINR(order.deliveryFee)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-medium text-[#26201B] pt-2 border-t border-[#26201B]/10">
                      <span>Total</span>
                      <span className="font-mono tabular-nums text-[#3B2E26]">{formatINR(order.total)}</span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-5 space-y-6">
                  <div className="bg-[#F5F0E8] border border-[#26201B]/10 p-5 text-sm space-y-2.5">
                    <h3 className="font-serif text-lg font-medium text-[#26201B]">
                      {order.fulfilmentType === 'pickup' ? 'Pickup Details' : 'Delivery Details'}
                    </h3>
                    {order.fulfilmentType === 'pickup' ? (
                      <>
                        <p className="text-[#6E6359]">
                          Window: <strong className="text-[#26201B]">{order.pickupTimeSlot}</strong>
                        </p>
                        <p className="text-xs text-[#6E6359]">
                          24, Sunrise Avenue, Satellite, Ahmedabad
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[#6E6359]">
                          Area: <strong className="text-[#26201B]">{order.deliveryArea}</strong>
                        </p>
                        <p className="text-xs text-[#26201B]">{order.deliveryAddress}</p>
                      </>
                    )}
                    <p className="text-xs text-[#6E6359] flex items-center gap-1.5 pt-1">
                      <AnimatedClockIcon className="w-3.5 h-3.5 text-[#3B2E26]" />
                      Est. prep: ~{order.estimatedPrepMinutes} minutes
                    </p>
                  </div>

                  <div>
                    <h3 className="font-serif text-lg font-medium text-[#26201B] mb-3">
                      Timeline Updates
                    </h3>
                    <ul className="space-y-3 text-xs border-t border-[#26201B]/10 pt-3">
                      {order.statusHistory.map((ev, i) => (
                        <li key={i} className="flex justify-between gap-3">
                          <div>
                            <p className="font-medium text-[#26201B]">{ev.status}</p>
                            {ev.note && <p className="text-[#6E6359] mt-0.5">{ev.note}</p>}
                          </div>
                          <span className="font-mono tabular-nums text-[#6E6359] shrink-0">
                            {new Date(ev.timestamp).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Asia/Kolkata',
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
