import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import type { Reservation, ReservationStatus, StoreSettings } from '../../types';
import {
  AnimatedPhoneIcon,
  AnimatedPlusIcon,
  AnimatedRefreshIcon,
  AnimatedSearchIcon,
  AnimatedTrashIcon,
} from '../../components/AnimatedIcons';

const RES_STATUSES: ReservationStatus[] = ['Pending', 'Confirmed', 'Cancelled', 'Completed', 'No-show'];

export function AdminReservationsPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ReservationStatus>('All');

  // Slot & capacity config
  const [newSlot, setNewSlot] = useState('');
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminReservations();
      setReservations(res.reservations);
      setSettings(res.settings);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load reservations.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reservations.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (dateFilter && r.date !== dateFilter) return false;
      if (!q) return true;
      return (
        r.bookingRef.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [reservations, search, dateFilter, statusFilter]);

  const handleStatusChange = async (r: Reservation, status: ReservationStatus) => {
    try {
      const res = await api.updateReservationStatus(r.id, status);
      setReservations((prev) => prev.map((item) => (item.id === r.id ? res.reservation : item)));
      showToast(`Reservation ${r.bookingRef} marked as ${status}. Contact guest manually if needed.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update reservation.', 'error');
    }
  };

  const persistReservationConfig = async (patch: Partial<StoreSettings>) => {
    if (!settings) return;
    setSavingConfig(true);
    try {
      const res = await api.updateAdminSettings(patch);
      setSettings(res.settings);
      await refreshStore();
      showToast('Reservation availability settings saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save configuration.', 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#26201B]">Reservations</h1>
          <p className="text-xs text-[#6E6359] mt-1">
            No automated SMS or email alerts are sent. Use the saved phone number to notify guests manually after confirming or cancelling.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 border border-[#26201B]/20 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium hover:bg-[#EBE4D8] self-start sm:self-auto"
        >
          <AnimatedRefreshIcon spinning={loading} className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <AnimatedSearchIcon className="w-4 h-4 text-[#6E6359] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by booking reference, guest name, or phone..."
            className="w-full bg-[#F5F0E8] border border-[#26201B]/18 pl-9 pr-3 py-2 text-sm focus:border-[#3B2E26] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ReservationStatus)}
          className="bg-[#F5F0E8] border border-[#26201B]/18 px-3 py-2 text-sm focus:border-[#3B2E26] focus:outline-none"
        >
          <option value="All">Status: All</option>
          {RES_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="bg-[#F5F0E8] border border-[#26201B]/18 px-3 py-2 text-sm font-mono focus:border-[#3B2E26] focus:outline-none"
        />
      </div>

      {/* Reservations Table */}
      <div className="bg-[#FAF7F2] border border-[#26201B]/12 overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6E6359]">
            No reservations found for the selected filter.
          </div>
        ) : (
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#26201B]/12 text-xs text-[#6E6359] bg-[#F5F0E8]/60">
                <th className="py-3 px-4 font-medium">Reference</th>
                <th className="py-3 px-4 font-medium">Guest &amp; Contact</th>
                <th className="py-3 px-4 font-medium">Date &amp; Slot</th>
                <th className="py-3 px-4 font-medium">Guests &amp; Notes</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26201B]/10">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[#F5F0E8]/60">
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                    {r.bookingRef}
                    {r.isSeeded && <span className="block text-[10px] text-[#6E6359]">Seeded</span>}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-medium text-[#26201B] block">{r.customerName}</span>
                    <a
                      href={`tel:${r.customerPhone}`}
                      className="inline-flex items-center gap-1 font-mono text-xs text-[#3B2E26] hover:underline"
                    >
                      <AnimatedPhoneIcon className="w-3 h-3" />
                      {r.customerPhone}
                    </a>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                    <span className="block text-[#26201B]">{r.date}</span>
                    <span className="text-[#6E6359]">{r.timeSlot}</span>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <span className="font-medium text-[#26201B] tabular-nums block">
                      {r.guests} guest{r.guests > 1 ? 's' : ''}
                    </span>
                    {r.specialRequests && (
                      <span className="text-[#6E6359] line-clamp-2 max-w-xs">{r.specialRequests}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium">
                    <span
                      className={
                        r.status === 'Confirmed'
                          ? 'text-[#3B2E26]'
                          : r.status === 'Cancelled' || r.status === 'No-show'
                            ? 'text-[#8C3B32]'
                            : 'text-[#8C5B1A]'
                      }
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {r.status !== 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(r, 'Confirmed')}
                          className="px-2.5 py-1 text-xs bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B]"
                        >
                          Confirm
                        </button>
                      )}
                      {r.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(r, 'Completed')}
                          className="px-2.5 py-1 text-xs border border-[#26201B]/20 hover:bg-[#EBE4D8]"
                        >
                          Completed
                        </button>
                      )}
                      {r.status !== 'No-show' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(r, 'No-show')}
                          className="px-2.5 py-1 text-xs border border-[#26201B]/20 hover:bg-[#EBE4D8]"
                        >
                          No-show
                        </button>
                      )}
                      {r.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(r, 'Cancelled')}
                          className="px-2.5 py-1 text-xs border border-[#8C3B32]/35 text-[#8C3B32] hover:bg-[#8C3B32]/8"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Slot Capacity, Time Slots & Blocked Dates Configuration */}
      {settings && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-[#26201B]">Guest Capacity Limits</h2>
            <div>
              <label className="block text-xs font-medium text-[#26201B] mb-1.5">
                Max Guests per Time Slot
              </label>
              <input
                type="number"
                min={2}
                max={100}
                value={settings.maxGuestsPerSlot}
                onChange={(e) =>
                  setSettings({ ...settings, maxGuestsPerSlot: Math.max(2, Number(e.target.value)) })
                }
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#26201B] mb-1.5">
                Max Party Size per Booking
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={settings.maxPartySize}
                onChange={(e) =>
                  setSettings({ ...settings, maxPartySize: Math.max(1, Number(e.target.value)) })
                }
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <button
              type="button"
              disabled={savingConfig}
              onClick={() =>
                persistReservationConfig({
                  maxGuestsPerSlot: settings.maxGuestsPerSlot,
                  maxPartySize: settings.maxPartySize,
                })
              }
              className="w-full bg-[#3B2E26] text-[#F5F0E8] py-2.5 text-xs font-medium hover:bg-[#26201B]"
            >
              Save Guest Limits
            </button>
          </div>

          <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-[#26201B]">Available Time Slots</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
                placeholder="e.g. 05:30 PM"
                className="flex-1 bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = newSlot.trim();
                  if (!clean || settings.reservationSlots.includes(clean)) return;
                  const next = [...settings.reservationSlots, clean];
                  setNewSlot('');
                  persistReservationConfig({ reservationSlots: next });
                }}
                className="bg-[#3B2E26] text-[#F5F0E8] px-3 py-2 text-xs inline-flex items-center gap-1"
              >
                <AnimatedPlusIcon className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            <ul className="divide-y divide-[#26201B]/10 max-h-48 overflow-y-auto text-xs">
              {settings.reservationSlots.map((slot) => (
                <li key={slot} className="py-2 flex items-center justify-between">
                  <span className="font-mono tabular-nums">{slot}</span>
                  <button
                    type="button"
                    onClick={() =>
                      persistReservationConfig({
                        reservationSlots: settings.reservationSlots.filter((s) => s !== slot),
                      })
                    }
                    className="text-[#6E6359] hover:text-[#8C3B32]"
                    aria-label={`Remove ${slot}`}
                  >
                    <AnimatedTrashIcon className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-[#26201B]">Blocked Dates</h2>
            <p className="text-xs text-[#6E6359]">
              Prevent customers from reserving on private event or holiday dates.
            </p>
            <div className="flex gap-2">
              <input
                type="date"
                value={newBlockedDate}
                onChange={(e) => setNewBlockedDate(e.target.value)}
                className="flex-1 bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newBlockedDate || settings.blockedDates.includes(newBlockedDate)) return;
                  const next = [...settings.blockedDates, newBlockedDate].sort();
                  setNewBlockedDate('');
                  persistReservationConfig({ blockedDates: next });
                }}
                className="bg-[#3B2E26] text-[#F5F0E8] px-3 py-2 text-xs inline-flex items-center gap-1"
              >
                <AnimatedPlusIcon className="w-3.5 h-3.5" /> Block
              </button>
            </div>
            {settings.blockedDates.length === 0 ? (
              <p className="text-xs text-[#6E6359] pt-2">No dates currently blocked.</p>
            ) : (
              <ul className="divide-y divide-[#26201B]/10 text-xs">
                {settings.blockedDates.map((d) => (
                  <li key={d} className="py-2 flex items-center justify-between">
                    <span className="font-mono tabular-nums">{d}</span>
                    <button
                      type="button"
                      onClick={() =>
                        persistReservationConfig({
                          blockedDates: settings.blockedDates.filter((x) => x !== d),
                        })
                      }
                      className="text-[#6E6359] hover:text-[#8C3B32]"
                    >
                      Unblock
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
