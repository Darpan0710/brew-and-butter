import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { api } from '../lib/api';
import { getIstDateKey } from '../lib/ist';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import type { Reservation } from '../types';
import { EditorialImage } from '../components/EditorialImage';
import { CurtainReveal, EDITORIAL_EASE, Reveal, TextMaskReveal } from '../components/Reveal';
import { CoffeeSprigIllustration } from '../components/BrandFlourishes';
import {
  AnimatedCalendarIcon,
  AnimatedCheckCircleIcon,
  AnimatedClockIcon,
  AnimatedPhoneIcon,
  AnimatedUsersIcon,
} from '../components/AnimatedIcons';

function todayIso(): string {
  return getIstDateKey();
}

export function ReservationsPage() {
  const { settings } = useStore();
  const { showToast } = useToast();
  const prefersReduced = useReducedMotion();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [date, setDate] = useState(todayIso());
  const [timeSlot, setTimeSlot] = useState('');
  const [guests, setGuests] = useState(2);
  const [specialRequests, setSpecialRequests] = useState('');

  const [availability, setAvailability] = useState<{
    isPast: boolean;
    isBlocked: boolean;
    maxGuestsPerSlot: number;
    maxPartySize: number;
    slots: Array<{ timeSlot: string; bookedGuests: number; remainingGuests: number; available: boolean }>;
  } | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedReservation, setConfirmedReservation] = useState<Reservation | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setError(null);
    api
      .getReservationAvailability(date)
      .then((res) => {
        if (!active) return;
        setAvailability(res);
        setTimeSlot((prev) => {
          const valid = res.slots.find((s) => s.timeSlot === prev && s.available && s.remainingGuests >= guests);
          if (valid) return prev;
          const first = res.slots.find((s) => s.available && s.remainingGuests >= guests);
          return first ? first.timeSlot : '';
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to check table availability.');
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [date, guests]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    if (!timeSlot) {
      setError('Please select an available time slot.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createReservation({
        customerName,
        customerPhone,
        date,
        timeSlot,
        guests,
        specialRequests,
      });
      setConfirmedReservation(res.reservation);
      showToast(`Reservation request ${res.reservation.bookingRef} submitted.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const maxParty = availability?.maxPartySize || settings?.maxPartySize || 8;

  return (
    <div className="pb-24">
      <section className="border-b border-[#26201B]/12 bg-[#FAF7F2]">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10 py-10 md:py-14">
          <Reveal immediate delay={0.04} y={10}>
            <div className="flex items-center gap-4">
              <p className="text-xs font-medium text-[#9E7B56]">
                Table Bookings · No Advance Payment
              </p>
              <CoffeeSprigIllustration className="w-16 h-8 text-[#9E7B56]/70 hidden sm:block" />
            </div>
          </Reveal>
          <TextMaskReveal immediate delay={0.1}>
            <h1 className="font-serif text-4xl md:text-5xl font-medium text-[#26201B] mt-2">
              Reserve Your <span className="italic">Table</span>
            </h1>
          </TextMaskReveal>
          <Reveal immediate delay={0.2} y={14}>
            <p className="mt-4 text-base text-[#6E6359] max-w-2xl leading-relaxed">
              Book a table at our Satellite café for morning espresso, weekday catch-ups, or weekend brunch. Reservations begin in Pending status and our café team confirms manually by phone.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="max-w-[1380px] mx-auto px-5 md:px-10 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Booking Form or Confirmation Screen with AnimatePresence transition */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {confirmedReservation ? (
                <motion.div
                  key="reservation-confirmed"
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
                  className="bg-[#FAF7F2] border border-[#3B2E26]/35 p-8 md:p-10 space-y-6"
                >
                  <div className="flex items-start gap-4">
                    <AnimatedCheckCircleIcon className="w-7 h-7 text-[#3B2E26] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs text-[#3B2E26] font-medium">
                        Reservation Submitted · Status: {confirmedReservation.status}
                      </p>
                      <h2 className="font-serif text-3xl font-medium text-[#26201B] mt-1">
                        We&apos;ve received your table request
                      </h2>
                    </div>
                  </div>

                  <div className="bg-[#F5F0E8] border border-[#26201B]/12 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#6E6359]">Booking Reference</p>
                      <p className="font-mono text-2xl font-medium text-[#3B2E26] tabular-nums mt-0.5">
                        {confirmedReservation.bookingRef}
                      </p>
                    </div>
                    <span className="text-xs text-[#6E6359]">No advance payment required</span>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2">
                    <div>
                      <dt className="text-xs text-[#6E6359]">Guest Name</dt>
                      <dd className="font-medium text-[#26201B] mt-0.5">{confirmedReservation.customerName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6E6359]">Phone Number</dt>
                      <dd className="font-mono tabular-nums text-[#26201B] mt-0.5">
                        {confirmedReservation.customerPhone}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6E6359]">Date &amp; Time</dt>
                      <dd className="font-medium text-[#26201B] mt-0.5 tabular-nums">
                        {confirmedReservation.date} · {confirmedReservation.timeSlot}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6E6359]">Party Size</dt>
                      <dd className="font-medium text-[#26201B] mt-0.5 tabular-nums">
                        {confirmedReservation.guests} Guest{confirmedReservation.guests > 1 ? 's' : ''}
                      </dd>
                    </div>
                    {confirmedReservation.specialRequests && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-[#6E6359]">Special Requests</dt>
                        <dd className="text-[#26201B] mt-0.5">{confirmedReservation.specialRequests}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="pt-5 border-t border-[#26201B]/12 text-sm text-[#6E6359] leading-relaxed">
                    <p>
                      Brew &amp; Butter does not send automated SMS or email confirmations. Our café host will review your booking and call <span className="font-mono text-[#26201B]">{confirmedReservation.customerPhone}</span> if any update is needed.
                    </p>
                    <p className="mt-2">
                      Need to modify or cancel your reservation? Call us directly at{' '}
                      <a
                        href={`tel:${settings?.phone || '1234567890'}`}
                        className="font-mono text-[#3B2E26] underline underline-offset-4"
                      >
                        {settings?.phone || '1234567890'}
                      </a>{' '}
                      and quote <span className="font-mono text-[#26201B]">{confirmedReservation.bookingRef}</span>.
                    </p>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedReservation(null);
                        setSpecialRequests('');
                      }}
                      className="border border-[#26201B]/25 px-5 py-2.5 text-sm font-medium text-[#26201B] hover:bg-[#EBE4D8] transition-colors"
                    >
                      Make Another Reservation
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="reservation-form"
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.55, delay: 0.14, ease: EDITORIAL_EASE }}
                  onSubmit={handleSubmit}
                  className="bg-[#FAF7F2] border border-[#26201B]/12 p-7 md:p-10 space-y-6"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="res-name" className="block text-xs font-medium text-[#26201B] mb-2">
                        Full Name *
                      </label>
                      <input
                        id="res-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Meera Deshmukh"
                        className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm text-[#26201B] focus:border-[#3B2E26] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="res-phone" className="block text-xs font-medium text-[#26201B] mb-2">
                        Phone Number *
                      </label>
                      <input
                        id="res-phone"
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm text-[#26201B] font-mono tabular-nums focus:border-[#3B2E26] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="res-date" className="block text-xs font-medium text-[#26201B] mb-2">
                        Preferred Date *
                      </label>
                      <input
                        id="res-date"
                        type="date"
                        required
                        min={todayIso()}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm text-[#26201B] font-mono focus:border-[#3B2E26] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="res-guests" className="block text-xs font-medium text-[#26201B] mb-2">
                        Number of Guests *
                      </label>
                      <select
                        id="res-guests"
                        value={guests}
                        onChange={(e) => setGuests(Number(e.target.value))}
                        className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm text-[#26201B] focus:border-[#3B2E26] focus:outline-none"
                      >
                        {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n} Guest{n > 1 ? 's' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Live Slot Selector with Tactile Selection Motion */}
                  <div>
                    <div className="flex items-baseline justify-between mb-2.5">
                      <label className="text-xs font-medium text-[#26201B]">
                        Select Available Time Slot *
                      </label>
                      {availability && !availability.isBlocked && (
                        <span className="text-xs text-[#6E6359] tabular-nums">
                          Max {availability.maxGuestsPerSlot} guests / slot
                        </span>
                      )}
                    </div>

                    {loadingSlots ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                          <div key={n} className="h-12 bg-[#EBE4D8] animate-pulse" />
                        ))}
                      </div>
                    ) : availability?.isBlocked ? (
                      <div className="p-4 bg-[#EBE4D8] text-sm text-[#26201B]">
                        Online reservations are unavailable on <span className="font-mono">{date}</span> (blocked by café schedule). Please pick another date.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                        {(availability?.slots || []).map((slot) => {
                          const canFit = slot.available && slot.remainingGuests >= guests;
                          const active = timeSlot === slot.timeSlot && canFit;
                          return (
                            <motion.button
                              key={slot.timeSlot}
                              type="button"
                              whileTap={prefersReduced || !canFit ? undefined : { scale: 0.96 }}
                              disabled={!canFit}
                              onClick={() => setTimeSlot(slot.timeSlot)}
                              className={`px-3 py-2.5 border text-left transition-colors ${
                                active
                                  ? 'bg-[#3B2E26] text-[#F5F0E8] border-[#3B2E26]'
                                  : canFit
                                    ? 'bg-[#F5F0E8] text-[#26201B] border-[#26201B]/18 hover:border-[#3B2E26]'
                                    : 'bg-[#EBE4D8]/60 text-[#6E6359]/60 border-[#26201B]/10 cursor-not-allowed line-through'
                              }`}
                            >
                              <span className="block font-mono text-xs tabular-nums font-medium">
                                {slot.timeSlot}
                              </span>
                              <span
                                className={`block text-[11px] mt-0.5 tabular-nums ${
                                  active ? 'text-[#C8AE8C]' : 'text-[#6E6359]'
                                }`}
                              >
                                {canFit ? `${slot.remainingGuests} seats left` : 'Full'}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="res-notes" className="block text-xs font-medium text-[#26201B] mb-2">
                      Special Requests (Optional)
                    </label>
                    <textarea
                      id="res-notes"
                      rows={3}
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="Window seat, birthday pastry plate, quiet work table..."
                      className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm text-[#26201B] focus:border-[#3B2E26] focus:outline-none"
                    />
                  </div>

                  {error && (
                    <div role="alert" className="p-3.5 bg-[#2C1615] text-[#FAF7F2] text-sm">
                      {error}
                    </div>
                  )}

                  <motion.button
                    type="submit"
                    whileTap={prefersReduced ? undefined : { scale: 0.99 }}
                    disabled={submitting || !timeSlot || Boolean(availability?.isBlocked)}
                    className="w-full bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] disabled:opacity-45 disabled:cursor-not-allowed py-3.5 px-6 text-sm font-medium transition-colors"
                  >
                    {submitting ? 'Submitting Request...' : 'Request Table Reservation'}
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Right Editorial Café Info Column */}
          <aside className="lg:col-span-5 space-y-6">
            <CurtainReveal immediate delay={0.2} className="border border-[#26201B]/12">
              <EditorialImage
                src="/images/gallery/gallery-cafe-seating.webp"
                alt="Window seating at Brew & Butter"
                aspectClassName="aspect-[16/10]"
                priority
              />
            </CurtainReveal>

            <Reveal immediate delay={0.3} y={16}>
              <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-7 space-y-5">
                <h2 className="font-serif text-2xl font-medium text-[#26201B]">
                  Dining Room Notes
                </h2>
                <ul className="space-y-4 text-sm text-[#6E6359]">
                  <li className="flex items-start gap-3">
                    <AnimatedCalendarIcon className="w-4 h-4 text-[#3B2E26] shrink-0 mt-0.5" />
                    <span>
                      Tables are held for 15 minutes past your reserved time. Walk-in counter seats are also open throughout the day.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <AnimatedUsersIcon className="w-4 h-4 text-[#3B2E26] shrink-0 mt-0.5" />
                    <span>
                      Online bookings support up to {maxParty} guests per party. For larger gatherings, please telephone the café desk.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <AnimatedClockIcon className="w-4 h-4 text-[#3B2E26] shrink-0 mt-0.5" />
                    <div>
                      <p>{settings?.openingHours.weekdays || 'Mon – Fri: 8:00 AM – 10:30 PM'}</p>
                      <p>{settings?.openingHours.weekends || 'Sat – Sun: 8:00 AM – 11:30 PM'}</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <AnimatedPhoneIcon className="w-4 h-4 text-[#3B2E26] shrink-0 mt-0.5" />
                    <span>
                      Reservation changes: <span className="font-mono text-[#26201B]">{settings?.phone || '1234567890'}</span>
                    </span>
                  </li>
                </ul>
              </div>
            </Reveal>
          </aside>
        </div>
      </section>
    </div>
  );
}
