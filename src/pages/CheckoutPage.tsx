import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useOnlineStatus } from '../hooks/usePWA';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { api, formatINR } from '../lib/api';
import { getIstMinutesOfDay } from '../lib/ist';
import { saveLastOrder } from '../lib/lastOrder';
import type { FulfilmentType, Order, PaymentMethod } from '../types';
import { EDITORIAL_EASE, Reveal, TextMaskReveal } from '../components/Reveal';
import { CoffeeSprigIllustration } from '../components/BrandFlourishes';
import {
  AnimatedAlertTriangleIcon,
  AnimatedArrowRightIcon,
  AnimatedCheckCircleIcon,
  AnimatedCloseIcon,
  AnimatedCopyIcon,
  AnimatedCreditCardIcon,
  AnimatedShieldCheckIcon,
  AnimatedStoreIcon,
  AnimatedTruckIcon,
  AnimatedWifiOffIcon,
} from '../components/AnimatedIcons';

function parseSlotMinutes(slot: string): number {
  const match = slot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let h = Number(match[1]);
  const m = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return h * 60 + m;
}

export function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { settings } = useStore();
  const { showToast } = useToast();
  const isOnline = useOnlineStatus();
  const prefersReduced = useReducedMotion();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');

  const [fulfilmentType, setFulfilmentType] = useState<FulfilmentType>('pickup');
  const [pickupTimeSlot, setPickupTimeSlot] = useState('ASAP');
  const [deliveryArea, setDeliveryArea] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('online_demo');

  const [showSimModal, setShowSimModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Sync defaults when settings load
  useEffect(() => {
    if (!settings) return;
    if (!settings.deliveryEnabled && fulfilmentType === 'delivery') {
      setFulfilmentType('pickup');
    }
    if (settings.deliveryAreas.length > 0 && !deliveryArea) {
      setDeliveryArea(settings.deliveryAreas[0].name);
    }
  }, [settings, fulfilmentType, deliveryArea]);

  // Keep paymentMethod valid when switching fulfilment or when settings disable a method
  useEffect(() => {
    if (!settings) return;
    const pm = settings.paymentMethods;
    const isMethodAllowed = (m: PaymentMethod) => {
      if (m === 'online_demo') return pm.onlineDemo;
      if (m === 'cash_pickup') return fulfilmentType === 'pickup' && pm.cashPickup;
      if (m === 'upi_cafe') return fulfilmentType === 'pickup' && pm.upiCafe;
      if (m === 'cash_delivery') return fulfilmentType === 'delivery' && pm.cashDelivery;
      return false;
    };
    if (!isMethodAllowed(paymentMethod)) {
      const candidates: PaymentMethod[] =
        fulfilmentType === 'pickup'
          ? ['online_demo', 'cash_pickup', 'upi_cafe']
          : ['online_demo', 'cash_delivery'];
      const next = candidates.find(isMethodAllowed);
      if (next) setPaymentMethod(next);
    }
  }, [fulfilmentType, paymentMethod, settings]);

  // Filter pickup slots respecting café preparation time in Asia/Kolkata (IST)
  const availablePickupSlots = useMemo(() => {
    const allSlots = settings?.pickupSlots || [];
    const prep = settings?.prepTimeMinutes ?? 20;
    const minMinutes = getIstMinutesOfDay() + prep;
    const future = allSlots.filter((s) => parseSlotMinutes(s) >= minMinutes);
    // If testing late at night after closing, keep evening/next-window slots labelled cleanly
    return future.length > 0 ? future : allSlots;
  }, [settings]);

  const deliveryFee = useMemo(() => {
    if (fulfilmentType !== 'delivery' || !settings?.deliveryEnabled) return 0;
    const area = settings.deliveryAreas.find((a) => a.name === deliveryArea);
    return area ? area.fee : settings.deliveryFeeDefault;
  }, [fulfilmentType, settings, deliveryArea]);

  const taxRate = settings?.taxRatePercent ?? 5;
  const taxAmount = Math.round((subtotal * taxRate) / 100);
  const total = subtotal + taxAmount + deliveryFee;

  const validateBeforeSubmit = (): string | null => {
    if (!isOnline) {
      return 'You appear to be offline. Placing an order requires an active internet connection.';
    }
    if (customerName.trim().length < 2) return 'Please enter your full name.';
    if (!/^[0-9+\-()]{8,15}$/.test(customerPhone.replace(/\s+/g, ''))) {
      return 'Please enter a valid phone number (8–15 digits).';
    }
    if (customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      return 'Please enter a valid email address or leave it blank.';
    }
    if (fulfilmentType === 'delivery') {
      if (!deliveryArea) return 'Please select a delivery area.';
      if (deliveryAddress.trim().length < 8) return 'Please enter your full street/apartment delivery address.';
    }
    return null;
  };

  const submitOrder = async (simulationOutcome?: 'success' | 'failed' | 'cancelled') => {
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        fulfilmentType,
        pickupTimeSlot: fulfilmentType === 'pickup' ? pickupTimeSlot : undefined,
        deliveryArea: fulfilmentType === 'delivery' ? deliveryArea : undefined,
        deliveryAddress: fulfilmentType === 'delivery' ? deliveryAddress.trim() : undefined,
        paymentMethod,
        simulationOutcome,
        notes: notes.trim() || undefined,
        items: items.map((i) => ({
          menuItemId: i.menuItemId,
          quantity: i.quantity,
          selectedCustomizations: i.selectedCustomizations,
        })),
      });
      setShowSimModal(false);
      setConfirmedOrder(res.order);
      saveLastOrder(res.order);
      clearCart();
      showToast(`Order ${res.order.orderNumber} confirmed.`);
    } catch (err) {
      setShowSimModal(false);
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const validationError = validateBeforeSubmit();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    if (paymentMethod === 'online_demo') {
      setShowSimModal(true);
    } else {
      submitOrder();
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    showToast(`${label} copied.`);
  };

  // Order Confirmation Receipt Screen
  if (confirmedOrder) {
    const trackingUrl = `/order-tracking?order=${encodeURIComponent(
      confirmedOrder.orderNumber
    )}&token=${encodeURIComponent(confirmedOrder.lookupToken)}`;

    return (
      <div className="max-w-3xl mx-auto px-5 md:px-10 py-14 md:py-20">
        <Reveal immediate y={20}>
          <div className="bg-[#FAF7F2] border border-[#3B2E26]/35 p-8 md:p-10 space-y-7">
          <div className="flex items-start gap-4">
            <AnimatedCheckCircleIcon className="w-8 h-8 text-[#3B2E26] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-[#3B2E26] font-medium">
                Order Confirmed · {confirmedOrder.status}
              </p>
              <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#26201B] mt-1">
                Thank you, {confirmedOrder.customerName}
              </h1>
              <p className="text-sm text-[#6E6359] mt-2">
                Your order is now queued with our kitchen. Save your order number and secure lookup token to track live progress.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F5F0E8] border border-[#26201B]/12 p-5">
            <div>
              <p className="text-xs text-[#6E6359]">Order Number</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-2xl font-bold text-[#3B2E26] tabular-nums">
                  {confirmedOrder.orderNumber}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(confirmedOrder.orderNumber, 'Order number')}
                  aria-label="Copy order number"
                  className="p-1 text-[#6E6359] hover:text-[#26201B]"
                >
                  <AnimatedCopyIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs text-[#6E6359]">Secure Lookup Token</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-sm text-[#26201B] break-all">
                  {confirmedOrder.lookupToken}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(confirmedOrder.lookupToken, 'Lookup token')}
                  aria-label="Copy lookup token"
                  className="p-1 text-[#6E6359] hover:text-[#26201B] shrink-0"
                >
                  <AnimatedCopyIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm border-y border-[#26201B]/12 py-5">
            <div>
              <dt className="text-xs text-[#6E6359]">Payment Status</dt>
              <dd className="font-medium text-[#26201B] mt-0.5">{confirmedOrder.paymentStatus}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E6359]">Fulfilment</dt>
              <dd className="font-medium text-[#26201B] mt-0.5 capitalize">
                {confirmedOrder.fulfilmentType === 'pickup'
                  ? `Café Pickup · ${confirmedOrder.pickupTimeSlot}`
                  : `Delivery · ${confirmedOrder.deliveryArea}`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#6E6359]">Estimated Prep Time</dt>
              <dd className="font-medium text-[#26201B] mt-0.5 tabular-nums">
                ~{confirmedOrder.estimatedPrepMinutes} minutes
              </dd>
            </div>
          </dl>

          {confirmedOrder.fulfilmentType === 'delivery' && confirmedOrder.deliveryAddress && (
            <p className="text-xs text-[#6E6359]">
              Delivering to: <span className="text-[#26201B]">{confirmedOrder.deliveryAddress}</span>
            </p>
          )}

          <div>
            <h2 className="font-serif text-lg font-medium text-[#26201B] mb-3">Order Summary</h2>
            <ul className="divide-y divide-[#26201B]/10 text-sm">
              {confirmedOrder.items.map((item, idx) => (
                <li key={`${item.menuItemId}-${idx}`} className="py-2.5 flex justify-between gap-4">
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
            <div className="mt-4 pt-3 border-t border-[#26201B]/12 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6E6359]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(confirmedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6E6359]">
                <span>GST</span>
                <span className="font-mono tabular-nums">{formatINR(confirmedOrder.taxAmount)}</span>
              </div>
              {confirmedOrder.deliveryFee > 0 && (
                <div className="flex justify-between text-[#6E6359]">
                  <span>Delivery Charge ({confirmedOrder.deliveryArea})</span>
                  <span className="font-mono tabular-nums">{formatINR(confirmedOrder.deliveryFee)}</span>
                </div>
              )}
              <div className="flex justify-between font-medium text-[#26201B] pt-2 border-t border-[#26201B]/10 text-base">
                <span>Total</span>
                <span className="font-mono tabular-nums text-[#3B2E26]">{formatINR(confirmedOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={trackingUrl}
              className="inline-flex items-center gap-2 bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] px-6 py-3 text-sm font-medium transition-colors"
            >
              Track This Order
              <AnimatedArrowRightIcon className="w-4 h-4" />
            </Link>
            <Link
              to="/menu"
              className="border border-[#26201B]/25 px-6 py-3 text-sm font-medium text-[#26201B] hover:bg-[#EBE4D8] transition-colors"
            >
              Back to Menu
            </Link>
          </div>
        </div>
        </Reveal>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center">
        <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-10">
          <h1 className="font-serif text-3xl text-[#26201B]">Your bag is empty</h1>
          <p className="text-sm text-[#6E6359] mt-2">
            Add coffee, pastries, or light meals to your bag before checking out.
          </p>
          <Link
            to="/menu"
            className="mt-6 inline-flex items-center gap-2 bg-[#3B2E26] text-[#F5F0E8] px-6 py-3 text-sm font-medium"
          >
            Browse Menu
            <AnimatedArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <section className="border-b border-[#26201B]/12 bg-[#FAF7F2]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-12 md:py-16">
          <Reveal immediate delay={0.04} y={10}>
            <div className="flex items-center gap-4">
              <p className="text-xs font-medium text-[#9E7B56]">
                Guest Checkout · No Account Required
              </p>
              <CoffeeSprigIllustration className="w-16 h-8 text-[#9E7B56]/70 hidden sm:block" />
            </div>
          </Reveal>
          <TextMaskReveal immediate delay={0.1}>
            <h1 className="font-serif text-4xl md:text-5xl font-bold text-[#26201B] mt-2">
              Complete Your <span className="italic">Order</span>
            </h1>
          </TextMaskReveal>
        </div>
      </section>

      <div className="max-w-[1380px] mx-auto px-5 md:px-10 pt-10">
        {!isOnline && (
          <div className="mb-8 p-4 bg-[#26201B] text-[#F5F0E8] text-sm flex items-center gap-3">
            <AnimatedWifiOffIcon className="w-4 h-4 text-[#D8B472] shrink-0" />
            <span>Checkout and simulated demo payments require an active internet connection.</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Checkout Details */}
          <Reveal immediate delay={0.14} y={16} className="lg:col-span-7 space-y-8">
            {/* 1. Customer Details */}
            <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 md:p-8 space-y-5">
              <h2 className="font-serif text-2xl font-medium text-[#26201B]">1. Your Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="co-name" className="block text-xs font-medium text-[#26201B] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="co-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm focus:border-[#3B2E26] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="co-phone" className="block text-xs font-medium text-[#26201B] mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    id="co-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit phone number"
                    className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm font-mono tabular-nums focus:border-[#3B2E26] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="co-email" className="block text-xs font-medium text-[#26201B] mb-1.5">
                  Email Address (Optional)
                </label>
                <input
                  id="co-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Optional for order reference"
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm focus:border-[#3B2E26] focus:outline-none"
                />
              </div>
            </div>

            {/* 2. Fulfilment Method */}
            <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 md:p-8 space-y-5">
              <h2 className="font-serif text-2xl font-medium text-[#26201B]">2. Fulfilment</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFulfilmentType('pickup')}
                  className={`p-4 border text-left transition-colors ${
                    fulfilmentType === 'pickup'
                      ? 'border-[#3B2E26] bg-[#3B2E26]/8'
                      : 'border-[#26201B]/15 hover:border-[#26201B]/35'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium text-sm text-[#26201B]">
                    <AnimatedStoreIcon className="w-4 h-4 text-[#3B2E26]" />
                    Café Pickup
                  </div>
                  <p className="text-xs text-[#6E6359] mt-1">
                    Collect at 24, Sunrise Avenue · Ready in ~{settings?.prepTimeMinutes || 20} mins
                  </p>
                </button>

                {settings?.deliveryEnabled && (
                  <button
                    type="button"
                    onClick={() => setFulfilmentType('delivery')}
                    className={`p-4 border text-left transition-colors ${
                      fulfilmentType === 'delivery'
                        ? 'border-[#3B2E26] bg-[#3B2E26]/8'
                        : 'border-[#26201B]/15 hover:border-[#26201B]/35'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-sm text-[#26201B]">
                      <AnimatedTruckIcon className="w-4 h-4 text-[#3B2E26]" />
                      Local Delivery
                    </div>
                    <p className="text-xs text-[#6E6359] mt-1">
                      Delivered across selected Satellite &amp; West Ahmedabad zones
                    </p>
                  </button>
                )}
              </div>

              {fulfilmentType === 'pickup' ? (
                <div>
                  <label htmlFor="co-slot" className="block text-xs font-medium text-[#26201B] mb-1.5">
                    Pickup Time Slot *
                  </label>
                  <select
                    id="co-slot"
                    value={pickupTimeSlot}
                    onChange={(e) => setPickupTimeSlot(e.target.value)}
                    className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm focus:border-[#3B2E26] focus:outline-none"
                  >
                    <option value="ASAP">
                      ASAP — Ready in ~{settings?.prepTimeMinutes || 20} mins
                    </option>
                    {availablePickupSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        Today · {slot}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="co-area" className="block text-xs font-medium text-[#26201B] mb-1.5">
                      Delivery Area *
                    </label>
                    <select
                      id="co-area"
                      value={deliveryArea}
                      onChange={(e) => setDeliveryArea(e.target.value)}
                      className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm focus:border-[#3B2E26] focus:outline-none"
                    >
                      {(settings?.deliveryAreas || []).map((a) => (
                        <option key={a.name} value={a.name}>
                          {a.name} (+{formatINR(a.fee)} delivery)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="co-addr" className="block text-xs font-medium text-[#26201B] mb-1.5">
                      Complete Delivery Address *
                    </label>
                    <textarea
                      id="co-addr"
                      rows={3}
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Flat / Bungalow number, Society, Street, Landmark"
                      className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm focus:border-[#3B2E26] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="co-notes" className="block text-xs font-medium text-[#26201B] mb-1.5">
                  Kitchen Instructions (Optional)
                </label>
                <input
                  id="co-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Extra napkins, less ice, allergy note..."
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm focus:border-[#3B2E26] focus:outline-none"
                />
              </div>
            </div>

            {/* 3. Demonstration Payment Options */}
            <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 md:p-8 space-y-5">
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#26201B]">
                  3. Payment Method (Demo)
                </h2>
                <p className="text-xs text-[#6E6359] mt-1">
                  No real payments are processed. Online payment runs a transparent demo simulation so you can test success, failure, and cancellation flows.
                </p>
              </div>

              <div className="space-y-2.5">
                {settings?.paymentMethods.onlineDemo !== false && (
                  <label
                    className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                      paymentMethod === 'online_demo'
                        ? 'border-[#3B2E26] bg-[#3B2E26]/8'
                        : 'border-[#26201B]/15 hover:border-[#26201B]/35'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'online_demo'}
                      onChange={() => setPaymentMethod('online_demo')}
                      className="mt-1 accent-[#3B2E26]"
                    />
                    <div>
                      <p className="text-sm font-medium text-[#26201B]">
                        Online Payment — Demo Simulation Only
                      </p>
                      <p className="text-xs text-[#6E6359] mt-0.5">
                        Test successful, failed, or cancelled simulated payment outcomes. No real card or UPI charge occurs.
                      </p>
                    </div>
                  </label>
                )}

                {fulfilmentType === 'pickup' && settings?.paymentMethods.cashPickup && (
                  <label
                    className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                      paymentMethod === 'cash_pickup'
                        ? 'border-[#3B2E26] bg-[#3B2E26]/8'
                        : 'border-[#26201B]/15 hover:border-[#26201B]/35'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'cash_pickup'}
                      onChange={() => setPaymentMethod('cash_pickup')}
                      className="mt-1 accent-[#3B2E26]"
                    />
                    <div>
                      <p className="text-sm font-medium text-[#26201B]">Cash at Pickup</p>
                      <p className="text-xs text-[#6E6359] mt-0.5">
                        Order remains Unpaid until settled at the counter and confirmed by café staff.
                      </p>
                    </div>
                  </label>
                )}

                {fulfilmentType === 'pickup' && settings?.paymentMethods.upiCafe && (
                  <label
                    className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                      paymentMethod === 'upi_cafe'
                        ? 'border-[#3B2E26] bg-[#3B2E26]/8'
                        : 'border-[#26201B]/15 hover:border-[#26201B]/35'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'upi_cafe'}
                      onChange={() => setPaymentMethod('upi_cafe')}
                      className="mt-1 accent-[#3B2E26]"
                    />
                    <div>
                      <p className="text-sm font-medium text-[#26201B]">UPI at Café Counter</p>
                      <p className="text-xs text-[#6E6359] mt-0.5">
                        Scan at the Brew &amp; Butter desk upon collection. Remains Unpaid until staff confirmation.
                      </p>
                    </div>
                  </label>
                )}

                {fulfilmentType === 'delivery' &&
                  settings?.deliveryEnabled &&
                  settings.paymentMethods.cashDelivery && (
                    <label
                      className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors ${
                        paymentMethod === 'cash_delivery'
                          ? 'border-[#3B2E26] bg-[#3B2E26]/8'
                          : 'border-[#26201B]/15 hover:border-[#26201B]/35'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'cash_delivery'}
                        onChange={() => setPaymentMethod('cash_delivery')}
                        className="mt-1 accent-[#3B2E26]"
                      />
                      <div>
                        <p className="text-sm font-medium text-[#26201B]">Cash on Delivery</p>
                        <p className="text-xs text-[#6E6359] mt-0.5">
                          Pay in cash when your order arrives. Remains Unpaid until marked received by staff.
                        </p>
                      </div>
                    </label>
                  )}
              </div>
            </div>

            {error && (
              <div role="alert" className="p-4 bg-[#2C1615] text-[#FAF7F2] text-sm flex items-start gap-3">
                <AnimatedAlertTriangleIcon className="w-4 h-4 text-[#F4B4B0] shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </Reveal>

          {/* Right Order Summary */}
          <Reveal immediate delay={0.22} y={16} className="lg:col-span-5 lg:sticky lg:top-24">
          <aside className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 md:p-8 space-y-5">
            <h2 className="font-serif text-2xl font-medium text-[#26201B]">Order Summary</h2>
            <ul className="divide-y divide-[#26201B]/10 text-sm max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <li key={item.cartItemKey} className="py-3 first:pt-0 flex justify-between gap-3">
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
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-[#26201B]/12 space-y-2 text-sm">
              <div className="flex justify-between text-[#6E6359]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6E6359]">
                <span>GST ({taxRate}%)</span>
                <span className="font-mono tabular-nums">{formatINR(taxAmount)}</span>
              </div>
              {fulfilmentType === 'delivery' && (
                <div className="flex justify-between text-[#6E6359]">
                  <span>Delivery Charge ({deliveryArea})</span>
                  <span className="font-mono tabular-nums">{formatINR(deliveryFee)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-[#26201B] text-base pt-3 border-t border-[#26201B]/12">
                <span>Payable Total</span>
                <span className="font-mono font-bold text-xl tabular-nums text-[#3B2E26]">
                  {formatINR(total)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isOnline}
              className="w-full bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] disabled:opacity-45 disabled:cursor-not-allowed py-3.5 px-6 text-sm font-medium transition-colors"
            >
              {submitting
                ? 'Processing...'
                : paymentMethod === 'online_demo'
                  ? `Continue to Simulated Payment (${formatINR(total)})`
                  : `Place Order (${formatINR(total)})`}
            </button>
          </aside>
          </Reveal>
        </form>
      </div>

      {/* Simulated Online Payment Modal */}
      <AnimatePresence>
      {showSimModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[120] bg-[#26201B]/75 flex items-center justify-center p-4"
          onClick={() => !submitting && setShowSimModal(false)}
        >
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sim-pay-title"
            className="w-full max-w-md bg-[#FAF7F2] border border-[#26201B]/20 p-7 space-y-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#3B2E26] flex items-center gap-1.5">
                  <AnimatedShieldCheckIcon className="w-4 h-4" />
                  Demo Payment Simulator — Not a Real Transaction
                </p>
                <h2 id="sim-pay-title" className="font-serif text-2xl font-medium text-[#26201B] mt-1">
                  Simulate Online Payment
                </h2>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowSimModal(false)}
                aria-label="Close payment simulator"
                className="p-1 text-[#6E6359] hover:text-[#26201B]"
              >
                <AnimatedCloseIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#F5F0E8] border border-[#26201B]/12 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-sm text-[#26201B]">
                <AnimatedCreditCardIcon className="w-4 h-4 text-[#3B2E26]" />
                <span>Brew &amp; Butter Demo Checkout</span>
              </div>
              <span className="font-mono text-lg font-medium tabular-nums text-[#3B2E26]">
                {formatINR(total)}
              </span>
            </div>

            <p className="text-xs text-[#6E6359] leading-relaxed">
              Choose an outcome below to test the end-to-end order lifecycle. Only a <strong className="text-[#26201B]">Successful</strong> simulated payment will create a confirmed paid order. Failed or cancelled simulations do not confirm or charge an order.
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitOrder('success')}
                className="w-full bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] py-3 px-4 text-sm font-medium transition-colors"
              >
                {submitting ? 'Confirming...' : 'Simulate Successful Payment'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitOrder('failed')}
                className="w-full border border-[#8C3B32]/40 text-[#8C3B32] hover:bg-[#8C3B32]/8 py-2.5 px-4 text-sm font-medium transition-colors"
              >
                Simulate Failed Payment
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitOrder('cancelled')}
                className="w-full border border-[#26201B]/20 text-[#6E6359] hover:bg-[#EBE4D8] py-2.5 px-4 text-sm font-medium transition-colors"
              >
                Simulate Cancelled Payment
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
