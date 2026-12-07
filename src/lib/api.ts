import { demoStore } from './demoStore';
import type {
  GalleryImage,
  MenuItem,
  OrderStatus,
  ReservationStatus,
  SiteContent,
  StoreSettings,
} from '../types';

export const api = {
  // Public storefront (static seed + localStorage demo store; zero backend API dependency)
  getBootstrap: () => demoStore.getBootstrap(),

  getReservationAvailability: (date: string) => demoStore.getReservationAvailability(date),

  createReservation: (payload: {
    customerName: string;
    customerPhone: string;
    date: string;
    timeSlot: string;
    guests: number;
    specialRequests?: string;
  }) => demoStore.createReservation(payload),

  createOrder: (payload: Record<string, unknown>) => demoStore.createOrder(payload),

  trackOrder: (orderNumber: string, token: string) => demoStore.trackOrder(orderNumber, token),

  // Demo-only admin auth
  adminLogin: (email: string, password: string) => demoStore.adminLogin(email, password),

  adminLogout: () => demoStore.adminLogout(),

  adminMe: () => demoStore.adminMe(),

  updateAdminAccount: (payload: { name: string; currentPassword?: string; newPassword?: string }) =>
    demoStore.updateAdminAccount(payload),

  // Demo admin modules
  getAdminDashboard: () => demoStore.getAdminDashboard(),

  getAdminOrders: () => demoStore.getAdminOrders(),

  updateOrderStatus: (id: string, status: OrderStatus, note?: string) =>
    demoStore.updateOrderStatus(id, status, note),

  updateOrderPayment: (id: string, action: 'mark_paid' | 'refund_demo') =>
    demoStore.updateOrderPayment(id, action),

  getAdminReservations: () => demoStore.getAdminReservations(),

  updateReservationStatus: (id: string, status: ReservationStatus) =>
    demoStore.updateReservationStatus(id, status),

  getAdminMenu: () => demoStore.getAdminMenu(),

  createMenuItem: (payload: Partial<MenuItem>) => demoStore.createMenuItem(payload),

  updateMenuItem: (id: string, payload: Partial<MenuItem>) => demoStore.updateMenuItem(id, payload),

  deleteMenuItem: (id: string) => demoStore.deleteMenuItem(id),

  updateCategoryVisibility: (id: string, visible: boolean) =>
    demoStore.updateCategoryVisibility(id, visible),

  getAdminCustomers: () => demoStore.getAdminCustomers(),

  getAdminReports: () => demoStore.getAdminReports(),

  getAdminWebsite: () => demoStore.getAdminWebsite(),

  updateAdminWebsite: (payload: { siteContent?: Partial<SiteContent>; contactPatch?: Partial<StoreSettings> }) =>
    demoStore.updateAdminWebsite(payload),

  addGalleryImage: (payload: Partial<GalleryImage>) => demoStore.addGalleryImage(payload),

  deleteGalleryImage: (id: string) => demoStore.deleteGalleryImage(id),

  getAdminSettings: () => demoStore.getAdminSettings(),

  updateAdminSettings: (payload: Partial<StoreSettings>) => demoStore.updateAdminSettings(payload),

  resetDemoData: () => demoStore.resetDemoData(),
};

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
