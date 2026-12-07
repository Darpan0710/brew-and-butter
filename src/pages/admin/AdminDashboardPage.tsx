import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { api, formatINR } from '../../lib/api';
import type { Order, Reservation } from '../../types';
import { EDITORIAL_EASE, Reveal } from '../../components/Reveal';
import { AnimatedArrowRightIcon, AnimatedRefreshIcon } from '../../components/AnimatedIcons';

interface DashboardData {
  metrics: {
    todaysOrdersCount: number;
    todaysReservationsCount: number;
    totalRevenue: number;
    liveRevenue: number;
    seededRevenue: number;
    pendingOrdersCount: number;
    liveOrdersCount: number;
    seededOrdersCount: number;
  };
  popularProducts: Array<{ name: string; quantity: number; revenue: number }>;
  recentOrders: Order[];
  upcomingReservations: Reservation[];
  dailySales: Array<{ date: string; label: string; revenue: number; orders: number }>;
}

export function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const prefersReduced = useReducedMotion();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getAdminDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#EBE4D8] animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-[#EBE4D8] animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-8 text-center">
        <p className="text-sm text-[#8C3B32]">{error || 'Failed to load dashboard data.'}</p>
        <button
          type="button"
          onClick={load}
          className="mt-4 bg-[#3B2E26] text-[#F5F0E8] px-5 py-2 text-xs font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  const maxDayRev = Math.max(1, ...data.dailySales.map((d) => d.revenue));

  return (
    <div className="space-y-8">
      {/* Header & Quick Actions */}
      <Reveal immediate y={12} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#26201B]">Café Overview</h1>
          <p className="text-xs text-[#6E6359] mt-1">
            Live SQLite metrics · Seeded demo records ({data.metrics.seededOrdersCount} orders) are separated from new session orders ({data.metrics.liveOrdersCount}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 border border-[#26201B]/20 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium hover:bg-[#EBE4D8] whitespace-nowrap transition-colors"
          >
            <AnimatedRefreshIcon spinning={loading} className="w-3.5 h-3.5" />
            Refresh
          </button>
          <Link
            to="/admin/orders"
            className="bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors"
          >
            Manage Orders
          </Link>
          <Link
            to="/admin/menu"
            className="border border-[#26201B]/20 bg-[#FAF7F2] hover:bg-[#EBE4D8] px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors"
          >
            Edit Menu
          </Link>
          <Link
            to="/admin/website-editor"
            className="border border-[#26201B]/20 bg-[#FAF7F2] hover:bg-[#EBE4D8] px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors"
          >
            Website Editor
          </Link>
        </div>
      </Reveal>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Reveal immediate delay={0.05} y={14}>
          <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-5 h-full">
            <p className="text-xs font-semibold text-[#6E6359]">Today&apos;s Orders</p>
            <p className="font-mono text-3xl font-bold tabular-nums text-[#26201B] mt-2">
              {data.metrics.todaysOrdersCount}
            </p>
            <p className="text-xs text-[#6E6359] mt-2 tabular-nums">
              {data.metrics.pendingOrdersCount} active in kitchen queue
            </p>
          </div>
        </Reveal>

        <Reveal immediate delay={0.1} y={14}>
          <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-5 h-full">
            <p className="text-xs font-semibold text-[#6E6359]">Today&apos;s Reservations</p>
            <p className="font-mono text-3xl font-bold tabular-nums text-[#26201B] mt-2">
              {data.metrics.todaysReservationsCount}
            </p>
            <p className="text-xs text-[#6E6359] mt-2">
              {data.upcomingReservations.length} upcoming bookings
            </p>
          </div>
        </Reveal>

        <Reveal immediate delay={0.15} y={14}>
          <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-5 h-full">
            <p className="text-xs font-semibold text-[#6E6359]">Total Demo Revenue</p>
            <p className="font-mono text-3xl font-bold tabular-nums text-[#3B2E26] mt-2">
              {formatINR(data.metrics.totalRevenue)}
            </p>
            <p className="text-xs text-[#6E6359] mt-2 tabular-nums">
              Live: {formatINR(data.metrics.liveRevenue)} · Seeded: {formatINR(data.metrics.seededRevenue)}
            </p>
          </div>
        </Reveal>

        <Reveal immediate delay={0.2} y={14}>
          <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-5 h-full">
            <p className="text-xs font-semibold text-[#6E6359]">Pending / Active Orders</p>
            <p className="font-mono text-3xl font-bold tabular-nums text-[#26201B] mt-2">
              {data.metrics.pendingOrdersCount}
            </p>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B2E26] mt-2 hover:underline underline-offset-4"
            >
              Open order queue <AnimatedArrowRightIcon className="w-3 h-3" />
            </Link>
          </div>
        </Reveal>
      </div>

      {/* Sales Overview + Popular Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Reveal immediate delay={0.22} y={16} className="lg:col-span-7 bg-[#FAF7F2] border border-[#26201B]/12 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif text-xl font-medium text-[#26201B]">7-Day Sales Overview</h2>
              <p className="text-xs text-[#6E6359] mt-0.5">
                Calculated from stored non-cancelled orders (seeded + new demo orders)
              </p>
            </div>
            <Link to="/admin/reports" className="text-xs text-[#3B2E26] hover:underline underline-offset-4 shrink-0">
              Full Reports
            </Link>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid grid-cols-7 gap-3 items-end h-48 pt-4 min-w-[440px]">
              {data.dailySales.map((day, idx) => {
                const pct = Math.max(4, Math.round((day.revenue / maxDayRev) * 100));
                const targetHeight = `${day.revenue > 0 ? pct : 3}%`;
                return (
                  <div key={day.date} className="flex flex-col items-center h-full justify-end gap-2">
                    <span className="font-mono text-[10px] tabular-nums text-[#6E6359]">
                      {day.revenue > 0 ? formatINR(day.revenue) : '₹0'}
                    </span>
                    <div className="w-full bg-[#EBE4D8] h-32 flex items-end overflow-hidden">
                      <motion.div
                        initial={prefersReduced ? false : { height: '0%' }}
                        animate={{ height: targetHeight }}
                        transition={{ duration: 0.6, delay: 0.24 + idx * 0.05, ease: EDITORIAL_EASE }}
                        className={`w-full ${
                          day.revenue > 0 ? 'bg-[#3B2E26]' : 'bg-[#26201B]/15'
                        }`}
                      />
                    </div>
                    <span className="text-[11px] text-[#6E6359] whitespace-nowrap">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>

        <Reveal immediate delay={0.28} y={16} className="lg:col-span-5 bg-[#FAF7F2] border border-[#26201B]/12 p-5 sm:p-6">
          <h2 className="font-serif text-xl font-medium text-[#26201B] mb-1">Popular Products</h2>
          <p className="text-xs text-[#6E6359] mb-5">Ranked by units sold across stored orders</p>

          {data.popularProducts.length === 0 ? (
            <p className="text-sm text-[#6E6359] py-8">No orders recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[#26201B]/10 text-sm">
              {data.popularProducts.map((p, idx) => (
                <li key={p.name} className="py-3 first:pt-0 flex items-center justify-between gap-4">
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-xs text-[#6E6359] tabular-nums">0{idx + 1}</span>
                    <span className="font-medium text-[#26201B] truncate">{p.name}</span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-xs tabular-nums text-[#3B2E26] font-medium block">
                      {formatINR(p.revenue)}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#6E6359]">
                      {p.quantity} sold
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>

      {/* Recent Orders + Upcoming Reservations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Reveal delay={0.05} className="lg:col-span-7 bg-[#FAF7F2] border border-[#26201B]/12 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-medium text-[#26201B]">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-[#3B2E26] hover:underline underline-offset-4">
              View all orders
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[420px]">
              <thead>
                <tr className="border-b border-[#26201B]/12 text-xs text-[#6E6359]">
                  <th className="py-2.5 pr-4 font-medium">Order</th>
                  <th className="py-2.5 pr-4 font-medium">Customer</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26201B]/8">
                {data.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F5F0E8]/70 transition-colors">
                    <td className="py-3 pr-4 font-mono font-bold text-xs tabular-nums">
                      {o.orderNumber}
                      {o.isSeeded && <span className="block text-[10px] font-medium text-[#6E6359]">Seeded</span>}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="font-semibold text-[#26201B] block">{o.customerName}</span>
                      <span className="text-xs text-[#6E6359] capitalize">{o.fulfilmentType}</span>
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <span className="font-semibold text-[#3B2E26] block">{o.status}</span>
                      <span className="text-[#6E6359]">{o.paymentStatus}</span>
                    </td>
                    <td className="py-3 text-right font-mono text-xs tabular-nums font-bold">
                      {formatINR(o.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-5 bg-[#FAF7F2] border border-[#26201B]/12 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-medium text-[#26201B]">Upcoming Reservations</h2>
            <Link
              to="/admin/reservations"
              className="text-xs text-[#3B2E26] hover:underline underline-offset-4"
            >
              Manage all
            </Link>
          </div>
          {data.upcomingReservations.length === 0 ? (
            <p className="text-sm text-[#6E6359] py-8">No upcoming pending or confirmed reservations.</p>
          ) : (
            <ul className="divide-y divide-[#26201B]/10 text-sm">
              {data.upcomingReservations.map((r) => (
                <li key={r.id} className="py-3 first:pt-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-[#26201B]">
                      {r.customerName} · <span className="tabular-nums">{r.guests} guests</span>
                    </p>
                    <p className="font-mono text-xs text-[#6E6359] tabular-nums mt-0.5">
                      {r.date} at {r.timeSlot} · {r.bookingRef}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      r.status === 'Confirmed' ? 'text-[#3B2E26]' : 'text-[#8C5B1A]'
                    }`}
                  >
                    {r.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>
    </div>
  );
}
