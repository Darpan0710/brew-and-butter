import React, { useEffect, useMemo, useState } from 'react';
import { api, formatINR } from '../../lib/api';
import { getIstDateKey } from '../../lib/ist';
import { useToast } from '../../context/ToastContext';
import type { Order, OrderStatus } from '../../types';
import {
  AnimatedCloseIcon,
  AnimatedCopyIcon,
  AnimatedRefreshIcon,
  AnimatedSearchIcon,
} from '../../components/AnimatedIcons';

const STATUS_FILTERS: Array<'All' | OrderStatus> = [
  'All',
  'Pending payment',
  'New order',
  'Accepted',
  'Preparing',
  'Ready for pickup',
  'Out for delivery',
  'Completed',
  'Rejected',
  'Cancelled',
  'Refunded',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminOrders();
      setOrders(res.orders);
      if (selectedOrder) {
        const refreshed = res.orders.find((o) => o.id === selectedOrder.id);
        if (refreshed) setSelectedOrder(refreshed);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load orders.', 'error');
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
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (dateFilter && getIstDateKey(o.createdAt) !== dateFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter, dateFilter]);

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    setBusy(true);
    try {
      const res = await api.updateOrderStatus(order.id, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.order : o)));
      setSelectedOrder(res.order);
      showToast(`Order ${order.orderNumber} updated to "${nextStatus}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update status.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePaymentAction = async (order: Order, action: 'mark_paid' | 'refund_demo') => {
    setBusy(true);
    try {
      const res = await api.updateOrderPayment(order.id, action);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.order : o)));
      setSelectedOrder(res.order);
      showToast(
        action === 'mark_paid'
          ? `Payment marked received for ${order.orderNumber}.`
          : `Simulated demo refund recorded for ${order.orderNumber}.`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update payment.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const copyTrackingLink = (order: Order) => {
    const url = `${window.location.origin}/order-tracking?order=${encodeURIComponent(
      order.orderNumber
    )}&token=${encodeURIComponent(order.lookupToken)}`;
    navigator.clipboard?.writeText(url);
    showToast(`Tracking link for ${order.orderNumber} copied.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#26201B]">Orders</h1>
          <p className="text-xs text-[#6E6359] mt-1">
            All status and payment changes persist immediately and sync to customer order tracking.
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
            placeholder="Search by order #, customer name, or phone..."
            className="w-full bg-[#F5F0E8] border border-[#26201B]/18 pl-9 pr-3 py-2 text-sm focus:border-[#3B2E26] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | OrderStatus)}
          aria-label="Filter by order status"
          className="bg-[#F5F0E8] border border-[#26201B]/18 px-3 py-2 text-sm focus:border-[#3B2E26] focus:outline-none"
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
          className="bg-[#F5F0E8] border border-[#26201B]/18 px-3 py-2 text-sm font-mono focus:border-[#3B2E26] focus:outline-none"
        />
        {(search || statusFilter !== 'All' || dateFilter) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('All');
              setDateFilter('');
            }}
            className="text-xs text-[#3B2E26] px-2 hover:underline underline-offset-4 whitespace-nowrap"
          >
            Clear
          </button>
        )}
      </div>

      {/* Orders Table + Inspector Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={`${selectedOrder ? 'xl:col-span-7' : 'xl:col-span-12'} bg-[#FAF7F2] border border-[#26201B]/12 overflow-x-auto`}>
          {loading && orders.length === 0 ? (
            <div className="p-8 text-sm text-[#6E6359]">Loading orders...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6E6359]">
              No orders match the current search or filter criteria.
            </div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#26201B]/12 text-xs text-[#6E6359] bg-[#F5F0E8]/60">
                  <th className="py-3 px-4 font-medium">Order</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium">Fulfilment</th>
                  <th className="py-3 px-4 font-medium">Status &amp; Payment</th>
                  <th className="py-3 px-4 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26201B]/10">
                {filtered.map((o) => {
                  const isSelected = selectedOrder?.id === o.id;
                  return (
                    <tr
                      key={o.id}
                      onClick={() => setSelectedOrder(o)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#3B2E26]/10' : 'hover:bg-[#F5F0E8]/70'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs font-medium text-[#26201B] tabular-nums block">
                          {o.orderNumber}
                        </span>
                        <span className="text-[11px] text-[#6E6359] tabular-nums">
                          {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })}
                          {o.isSeeded ? ' · Seeded' : ''}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-[#26201B] block">{o.customerName}</span>
                        <span className="font-mono text-xs text-[#6E6359] tabular-nums">{o.customerPhone}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6E6359]">
                        <span className="capitalize text-[#26201B] font-medium block">{o.fulfilmentType}</span>
                        <span>{o.fulfilmentType === 'pickup' ? o.pickupTimeSlot : o.deliveryArea}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <span className="font-medium text-[#3B2E26] block">{o.status}</span>
                        <span className={o.paymentStatus === 'Unpaid' ? 'text-[#8C5B1A]' : 'text-[#6E6359]'}>
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums font-medium">
                        {formatINR(o.total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Order Detail & Action Panel */}
        {selectedOrder && (
          <aside className="xl:col-span-5 bg-[#FAF7F2] border border-[#26201B]/15 p-6 space-y-6">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#26201B]/10">
              <div>
                <p className="text-xs text-[#6E6359]">
                  {selectedOrder.isSeeded ? 'Seeded Sample Order' : 'Live Demo Order'} ·{' '}
                  <span className="capitalize">{selectedOrder.fulfilmentType}</span>
                </p>
                <h2 className="font-mono text-2xl font-medium text-[#26201B] mt-0.5 tabular-nums">
                  {selectedOrder.orderNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="p-1.5 text-[#6E6359] hover:text-[#26201B]"
              >
                <AnimatedCloseIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Customer & Fulfilment info */}
            <div className="text-sm space-y-1.5 bg-[#F5F0E8] p-4 border border-[#26201B]/10">
              <p className="font-medium text-[#26201B]">{selectedOrder.customerName}</p>
              <p className="font-mono text-xs text-[#6E6359] tabular-nums">
                Tel: {selectedOrder.customerPhone}
                {selectedOrder.customerEmail ? ` · ${selectedOrder.customerEmail}` : ''}
              </p>
              <p className="text-xs text-[#6E6359]">
                {selectedOrder.fulfilmentType === 'pickup'
                  ? `Pickup Window: ${selectedOrder.pickupTimeSlot}`
                  : `Deliver to (${selectedOrder.deliveryArea}): ${selectedOrder.deliveryAddress}`}
              </p>
              {selectedOrder.notes && (
                <p className="text-xs text-[#3B2E26] pt-1">Note: {selectedOrder.notes}</p>
              )}
              <button
                type="button"
                onClick={() => copyTrackingLink(selectedOrder)}
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#3B2E26] hover:underline underline-offset-4"
              >
                <AnimatedCopyIcon className="w-3 h-3" />
                Copy secure customer tracking URL
              </button>
            </div>

            {/* Ordered Items */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6359] mb-2.5">
                Items &amp; Customisations
              </h3>
              <ul className="divide-y divide-[#26201B]/10 text-sm">
                {selectedOrder.items.map((item, idx) => (
                  <li key={`${item.menuItemId}-${idx}`} className="py-2.5 flex justify-between gap-3">
                    <div>
                      <p className="text-[#26201B]">
                        <span className="font-mono tabular-nums">{item.quantity}×</span> {item.name}
                      </p>
                      {item.selectedCustomizations.length > 0 && (
                        <p className="text-xs text-[#6E6359] mt-0.5">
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
                    <span className="font-mono text-xs tabular-nums shrink-0">
                      {formatINR(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 pt-3 border-t border-[#26201B]/12 text-xs space-y-1">
                <div className="flex justify-between text-[#6E6359]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatINR(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#6E6359]">
                  <span>GST</span>
                  <span className="font-mono tabular-nums">{formatINR(selectedOrder.taxAmount)}</span>
                </div>
                {selectedOrder.deliveryFee > 0 && (
                  <div className="flex justify-between text-[#6E6359]">
                    <span>Delivery Fee</span>
                    <span className="font-mono tabular-nums">{formatINR(selectedOrder.deliveryFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-medium text-[#26201B] pt-1.5">
                  <span>Total ({selectedOrder.paymentStatus})</span>
                  <span className="font-mono tabular-nums text-[#3B2E26]">{formatINR(selectedOrder.total)}</span>
                </div>
              </div>
            </div>

            {/* Workflow Status Actions */}
            <div className="space-y-3 pt-3 border-t border-[#26201B]/12">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6359]">
                Update Order Status (Current: {selectedOrder.status})
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusChange(selectedOrder, 'Accepted')}
                  className="px-3 py-2 text-xs font-medium border border-[#26201B]/20 hover:bg-[#EBE4D8] disabled:opacity-45"
                >
                  Accept Order
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusChange(selectedOrder, 'Preparing')}
                  className="px-3 py-2 text-xs font-medium border border-[#26201B]/20 hover:bg-[#EBE4D8] disabled:opacity-45"
                >
                  Mark Preparing
                </button>
                {selectedOrder.fulfilmentType === 'pickup' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusChange(selectedOrder, 'Ready for pickup')}
                    className="px-3 py-2 text-xs font-medium border border-[#3B2E26]/40 text-[#3B2E26] hover:bg-[#3B2E26]/10 disabled:opacity-45"
                  >
                    Ready for Pickup
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusChange(selectedOrder, 'Out for delivery')}
                    className="px-3 py-2 text-xs font-medium border border-[#3B2E26]/40 text-[#3B2E26] hover:bg-[#3B2E26]/10 disabled:opacity-45"
                  >
                    Out for Delivery
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusChange(selectedOrder, 'Completed')}
                  className="px-3 py-2 text-xs font-medium bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] disabled:opacity-45"
                >
                  Complete Order
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusChange(selectedOrder, 'Rejected')}
                  className="px-3 py-2 text-xs font-medium border border-[#8C3B32]/35 text-[#8C3B32] hover:bg-[#8C3B32]/8 disabled:opacity-45"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusChange(selectedOrder, 'Cancelled')}
                  className="px-3 py-2 text-xs font-medium border border-[#8C3B32]/35 text-[#8C3B32] hover:bg-[#8C3B32]/8 disabled:opacity-45"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Payment Controls */}
            <div className="space-y-2.5 pt-3 border-t border-[#26201B]/12">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6359]">
                Payment Controls ({selectedOrder.paymentMethod.replace('_', ' ')})
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedOrder.paymentStatus === 'Unpaid' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handlePaymentAction(selectedOrder, 'mark_paid')}
                    className="px-3.5 py-2 text-xs font-medium bg-[#26201B] text-[#F5F0E8] hover:bg-[#3B2E26] disabled:opacity-45"
                  >
                    Mark Cash / Counter Payment Received
                  </button>
                )}
                {selectedOrder.paymentStatus === 'Paid (Demo)' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handlePaymentAction(selectedOrder, 'refund_demo')}
                    className="px-3.5 py-2 text-xs font-medium border border-[#8C3B32]/40 text-[#8C3B32] hover:bg-[#8C3B32]/8 disabled:opacity-45"
                  >
                    Initiate Simulated Refund
                  </button>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
