import React, { useEffect, useState } from 'react';
import { api, formatINR } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { ReservationStatus } from '../../types';
import { AnimatedRefreshIcon } from '../../components/AnimatedIcons';

interface ReportsResponse {
  summary: {
    totalRevenue: number;
    seededRevenue: number;
    liveRevenue: number;
    totalOrders: number;
    validOrdersCount: number;
    seededOrdersCount: number;
    liveOrdersCount: number;
    averageOrderValue: number;
    totalReservations: number;
    totalGuestsBooked: number;
  };
  popularProducts: Array<{ name: string; category: string; quantity: number; revenue: number }>;
  categoryPerformance: Array<{ categoryId: string; name: string; itemsSold: number; revenue: number }>;
  dailySales: Array<{ date: string; label: string; revenue: number; orders: number }>;
  monthlySales: Array<{ month: string; revenue: number; orders: number }>;
  reservationOverview: Record<ReservationStatus, number>;
}

export function AdminReportsPage() {
  const { showToast } = useToast();
  const [report, setReport] = useState<ReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminReports();
      setReport(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load reports.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading && !report) {
    return <div className="h-72 bg-[#EBE4D8] animate-pulse" />;
  }

  if (!report) {
    return <div className="p-8 bg-[#FAF7F2] border border-[#26201B]/12 text-sm">No report data available.</div>;
  }

  const maxCatRev = Math.max(1, ...report.categoryPerformance.map((c) => c.revenue));
  const maxDayRev = Math.max(1, ...report.dailySales.map((d) => d.revenue));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#26201B]">Reports &amp; Analytics</h1>
          <p className="text-xs text-[#6E6359] mt-1">
            All figures are calculated directly from stored SQLite orders &amp; reservations (Seeded sample records: {report.summary.seededOrdersCount} · Live demo orders: {report.summary.liveOrdersCount}).
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 border border-[#26201B]/20 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium hover:bg-[#EBE4D8] self-start sm:self-auto"
        >
          <AnimatedRefreshIcon spinning={loading} className="w-3.5 h-3.5" />
          Recalculate
        </button>
      </div>

      {/* Top KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-5">
          <p className="text-xs font-semibold text-[#6E6359]">Total Revenue</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-[#3B2E26] mt-2">
            {formatINR(report.summary.totalRevenue)}
          </p>
          <p className="text-[11px] text-[#6E6359] mt-2 tabular-nums">
            Live: {formatINR(report.summary.liveRevenue)} · Seeded: {formatINR(report.summary.seededRevenue)}
          </p>
        </div>

        <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-5">
          <p className="text-xs font-semibold text-[#6E6359]">Total Orders</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-[#26201B] mt-2">
            {report.summary.totalOrders}
          </p>
          <p className="text-[11px] text-[#6E6359] mt-2 tabular-nums">
            {report.summary.validOrdersCount} non-cancelled
          </p>
        </div>

        <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-5">
          <p className="text-xs font-semibold text-[#6E6359]">Average Order Value</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-[#26201B] mt-2">
            {formatINR(report.summary.averageOrderValue)}
          </p>
          <p className="text-[11px] text-[#6E6359] mt-2">Across valid orders</p>
        </div>

        <div className="bg-[#FAF7F2] border border-[#26201B]/12 p-5">
          <p className="text-xs font-semibold text-[#6E6359]">Total Reservations</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-[#26201B] mt-2">
            {report.summary.totalReservations}
          </p>
          <p className="text-[11px] text-[#6E6359] mt-2 tabular-nums">
            {report.summary.totalGuestsBooked} active/completed guests
          </p>
        </div>
      </div>

      {/* 14-Day Daily Sales + Monthly Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 bg-[#FAF7F2] border border-[#26201B]/12 p-6">
          <h2 className="font-serif text-xl font-medium text-[#26201B] mb-1">Daily Sales (Last 14 Days)</h2>
          <p className="text-xs text-[#6E6359] mb-6">Revenue in INR per calendar day</p>
          <div className="grid grid-cols-7 sm:grid-cols-14 gap-2 items-end h-44">
            {report.dailySales.map((d) => {
              const hPct = Math.max(4, Math.round((d.revenue / maxDayRev) * 100));
              return (
                <div key={d.date} className="flex flex-col items-center h-full justify-end gap-1.5" title={`${d.label}: ${formatINR(d.revenue)} (${d.orders} orders)`}>
                  <div className="w-full bg-[#EBE4D8] h-32 flex items-end">
                    <div
                      style={{ height: `${d.revenue > 0 ? hPct : 3}%` }}
                      className={`w-full ${d.revenue > 0 ? 'bg-[#3B2E26]' : 'bg-[#26201B]/15'}`}
                    />
                  </div>
                  <span className="text-[10px] text-[#6E6359] font-mono tabular-nums truncate w-full text-center">
                    {d.date.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-4 bg-[#FAF7F2] border border-[#26201B]/12 p-6">
          <h2 className="font-serif text-xl font-medium text-[#26201B] mb-4">Monthly Sales</h2>
          <ul className="divide-y divide-[#26201B]/10 text-sm">
            {report.monthlySales.map((m) => (
              <li key={m.month} className="py-3 first:pt-0 flex items-center justify-between">
                <div>
                  <span className="font-medium text-[#26201B] block">{m.month}</span>
                  <span className="text-xs text-[#6E6359] tabular-nums">{m.orders} orders</span>
                </div>
                <span className="font-mono text-sm tabular-nums font-bold text-[#3B2E26]">
                  {formatINR(m.revenue)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 pt-5 border-t border-[#26201B]/12">
            <h3 className="font-serif text-lg font-bold text-[#26201B] mb-3">
              Reservation Breakdown
            </h3>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              {(Object.keys(report.reservationOverview) as ReservationStatus[]).map((status) => (
                <div key={status} className="flex justify-between bg-[#F5F0E8] px-3 py-2 border border-[#26201B]/10">
                  <dt className="text-[#6E6359]">{status}</dt>
                  <dd className="font-mono font-bold tabular-nums text-[#26201B]">
                    {report.reservationOverview[status]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>

      {/* Category Performance + Popular Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-[#FAF7F2] border border-[#26201B]/12 p-6">
          <h2 className="font-serif text-xl font-medium text-[#26201B] mb-5">Category Performance</h2>
          <div className="space-y-4">
            {report.categoryPerformance.map((c) => (
              <div key={c.categoryId} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-[#26201B]">{c.name}</span>
                  <span className="font-mono tabular-nums text-[#6E6359]">
                    {c.itemsSold} sold · <strong className="text-[#3B2E26]">{formatINR(c.revenue)}</strong>
                  </span>
                </div>
                <div className="h-2 bg-[#EBE4D8] w-full">
                  <div
                    style={{ width: `${Math.round((c.revenue / maxCatRev) * 100)}%` }}
                    className="h-full bg-[#3B2E26]"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 bg-[#FAF7F2] border border-[#26201B]/12 p-6">
          <h2 className="font-serif text-xl font-medium text-[#26201B] mb-5">Top Selling Products</h2>
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#26201B]/12 text-xs text-[#6E6359]">
                <th className="py-2 pr-3 font-medium">Product</th>
                <th className="py-2 pr-3 font-medium">Category</th>
                <th className="py-2 pr-3 font-medium text-right">Qty</th>
                <th className="py-2 font-medium text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26201B]/8 text-xs">
              {report.popularProducts.map((p) => (
                <tr key={p.name}>
                  <td className="py-2.5 pr-3 font-medium text-[#26201B]">{p.name}</td>
                  <td className="py-2.5 pr-3 text-[#6E6359]">{p.category}</td>
                  <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums">{p.quantity}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums font-bold text-[#3B2E26]">
                    {formatINR(p.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
