import React, { useEffect, useMemo, useState } from 'react';
import { api, formatINR } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { CustomerSummary } from '../../types';
import {
  AnimatedCloseIcon,
  AnimatedRefreshIcon,
  AnimatedSearchIcon,
} from '../../components/AnimatedIcons';

export function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CustomerSummary | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminCustomers();
      setCustomers(res.customers);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load customers.', 'error');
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
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q))
    );
  }, [customers, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#26201B]">Customers</h1>
          <p className="text-xs text-[#6E6359] mt-1">
            Derived strictly from placed demo orders and table reservations. No customer account registration required.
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

      <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-4">
        <div className="relative max-w-md">
          <AnimatedSearchIcon className="w-4 h-4 text-[#6E6359] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, phone, or email..."
            className="w-full bg-[#F5F0E8] border border-[#26201B]/18 pl-9 pr-3 py-2 text-sm focus:border-[#3B2E26] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={`${selected ? 'xl:col-span-7' : 'xl:col-span-12'} bg-[#FAF7F2] border border-[#26201B]/12 overflow-x-auto`}>
          {loading && customers.length === 0 ? (
            <div className="p-8 text-sm text-[#6E6359]">Loading customers...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6E6359]">No matching customer records.</div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#26201B]/12 text-xs text-[#6E6359] bg-[#F5F0E8]/60">
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium">Phone &amp; Email</th>
                  <th className="py-3 px-4 font-medium text-right">Orders</th>
                  <th className="py-3 px-4 font-medium text-right">Reservations</th>
                  <th className="py-3 px-4 font-medium text-right">Total Spend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26201B]/10">
                {filtered.map((c) => (
                  <tr
                    key={c.phone}
                    onClick={() => setSelected(c)}
                    className={`cursor-pointer transition-colors ${
                      selected?.phone === c.phone ? 'bg-[#3B2E26]/10' : 'hover:bg-[#F5F0E8]/70'
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-[#26201B] block">{c.name}</span>
                      <span className="text-[11px] text-[#6E6359]">
                        {c.isSeededOnly ? 'Sample Demo Record' : 'Active Session Guest'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="font-mono tabular-nums text-[#26201B] block">{c.phone}</span>
                      {c.email && <span className="text-[#6E6359]">{c.email}</span>}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      {c.totalOrders}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      {c.totalReservations}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums font-medium text-[#3B2E26]">
                      {formatINR(c.totalSpent)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {selected && (
          <aside className="xl:col-span-5 bg-[#FAF7F2] border border-[#26201B]/15 p-6 space-y-6">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#26201B]/10">
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#26201B]">{selected.name}</h2>
                <p className="font-mono text-xs text-[#6E6359] mt-0.5 tabular-nums">
                  {selected.phone} {selected.email ? `· ${selected.email}` : ''}
                </p>
                <p className="text-xs text-[#6E6359] mt-1">
                  Last activity: {new Date(selected.lastActivity).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close customer profile"
                className="p-1 text-[#6E6359] hover:text-[#26201B]"
              >
                <AnimatedCloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6359] mb-2.5">
                Order History ({selected.orders.length})
              </h3>
              {selected.orders.length === 0 ? (
                <p className="text-xs text-[#6E6359]">No orders placed yet.</p>
              ) : (
                <ul className="divide-y divide-[#26201B]/10 text-xs">
                  {selected.orders.map((o) => (
                    <li key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-medium text-[#26201B]">{o.orderNumber}</span>
                        <span className="text-[#6E6359] block">{o.status}</span>
                      </div>
                      <span className="font-mono tabular-nums font-medium text-[#3B2E26]">
                        {formatINR(o.total)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6359] mb-2.5">
                Reservation History ({selected.reservations.length})
              </h3>
              {selected.reservations.length === 0 ? (
                <p className="text-xs text-[#6E6359]">No table bookings yet.</p>
              ) : (
                <ul className="divide-y divide-[#26201B]/10 text-xs">
                  {selected.reservations.map((r) => (
                    <li key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-medium text-[#26201B]">{r.bookingRef}</span>
                        <span className="text-[#6E6359] block tabular-nums">
                          {r.date} · {r.timeSlot} ({r.guests} guests)
                        </span>
                      </div>
                      <span className="font-medium text-[#3B2E26]">{r.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
