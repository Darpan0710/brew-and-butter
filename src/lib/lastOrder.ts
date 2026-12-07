import type { Order, SelectedCustomization } from '../types';

export const LAST_ORDER_STORAGE_KEY = 'bb_last_order_v1';

export interface LastOrderItemSummary {
  menuItemId: string;
  name: string;
  quantity: number;
  selectedCustomizations: SelectedCustomization[];
}

export interface LastOrderSummary {
  orderNumber: string;
  createdAt: string;
  items: LastOrderItemSummary[];
}

export function saveLastOrder(order: Order): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!order || !Array.isArray(order.items) || order.items.length === 0) return;

    const payload: LastOrderSummary = {
      orderNumber: order.orderNumber,
      createdAt: order.createdAt || new Date().toISOString(),
      items: order.items.map((item) => ({
        menuItemId: item.menuItemId,
        name: item.name,
        quantity: item.quantity,
        selectedCustomizations: Array.isArray(item.selectedCustomizations)
          ? item.selectedCustomizations
          : [],
      })),
    };
    window.localStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function getLastOrder(): LastOrderSummary | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastOrderSummary>;
    if (
      !parsed ||
      typeof parsed.orderNumber !== 'string' ||
      !Array.isArray(parsed.items) ||
      parsed.items.length === 0
    ) {
      return null;
    }
    return {
      orderNumber: parsed.orderNumber,
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : '',
      items: parsed.items.filter(
        (i): i is LastOrderItemSummary =>
          Boolean(i) &&
          typeof i.menuItemId === 'string' &&
          typeof i.name === 'string' &&
          typeof i.quantity === 'number' &&
          i.quantity > 0
      ),
    };
  } catch {
    return null;
  }
}
