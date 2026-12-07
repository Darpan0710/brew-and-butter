import type {
  AdminUser,
  BootstrapPayload,
  CustomerSummary,
  GalleryImage,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  Reservation,
  ReservationStatus,
  SiteContent,
  StoreSettings,
} from '../types';

// In-memory CSRF token paired with HttpOnly server session cookie (no session token in JS or localStorage)
let csrfToken: string | null = null;

export function setCsrfToken(token: string | null) {
  csrfToken = token;
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  requireAuth = false
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const method = (options.method || 'GET').toUpperCase();
  if (requireAuth && csrfToken && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  const res = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      data?: Record<string, unknown>;
    };
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data as T;
}

export const api = {
  // Public storefront
  getBootstrap: () => request<BootstrapPayload>('/api/bootstrap'),

  getReservationAvailability: (date: string) =>
    request<{
      date: string;
      isPast: boolean;
      isBlocked: boolean;
      maxGuestsPerSlot: number;
      maxPartySize: number;
      slots: Array<{
        timeSlot: string;
        bookedGuests: number;
        remainingGuests: number;
        available: boolean;
      }>;
    }>(`/api/reservations/availability?date=${encodeURIComponent(date)}`),

  createReservation: (payload: {
    customerName: string;
    customerPhone: string;
    date: string;
    timeSlot: string;
    guests: number;
    specialRequests?: string;
  }) => request<{ reservation: Reservation }>('/api/reservations', { method: 'POST', body: JSON.stringify(payload) }),

  createOrder: (payload: Record<string, unknown>) =>
    request<{ order: Order }>('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),

  trackOrder: (orderNumber: string, token: string) =>
    request<{ order: Order }>(
      `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(token)}`
    ),

  // Admin auth
  adminLogin: (email: string, password: string) =>
    request<{ csrfToken: string; admin: AdminUser }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  adminLogout: () => request<{ ok: boolean }>('/api/admin/logout', { method: 'POST' }, true),

  adminMe: () => request<{ admin: AdminUser; csrfToken: string }>('/api/admin/me', {}, true),

  updateAdminAccount: (payload: { name: string; currentPassword?: string; newPassword?: string }) =>
    request<{ admin: AdminUser }>('/api/admin/account', { method: 'PUT', body: JSON.stringify(payload) }, true),

  // Admin modules
  getAdminDashboard: () =>
    request<{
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
    }>('/api/admin/dashboard', {}, true),

  getAdminOrders: () => request<{ orders: Order[] }>('/api/admin/orders', {}, true),

  updateOrderStatus: (id: string, status: OrderStatus, note?: string) =>
    request<{ order: Order }>(
      `/api/admin/orders/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status, note }) },
      true
    ),

  updateOrderPayment: (id: string, action: 'mark_paid' | 'refund_demo') =>
    request<{ order: Order }>(
      `/api/admin/orders/${encodeURIComponent(id)}/payment`,
      { method: 'PATCH', body: JSON.stringify({ action }) },
      true
    ),

  getAdminReservations: () =>
    request<{ reservations: Reservation[]; settings: StoreSettings }>('/api/admin/reservations', {}, true),

  updateReservationStatus: (id: string, status: ReservationStatus) =>
    request<{ reservation: Reservation }>(
      `/api/admin/reservations/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true
    ),

  getAdminMenu: () =>
    request<{ categories: MenuCategory[]; menuItems: MenuItem[] }>('/api/admin/menu', {}, true),

  createMenuItem: (payload: Partial<MenuItem>) =>
    request<{ item: MenuItem }>('/api/admin/menu/items', { method: 'POST', body: JSON.stringify(payload) }, true),

  updateMenuItem: (id: string, payload: Partial<MenuItem>) =>
    request<{ item: MenuItem }>(
      `/api/admin/menu/items/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),

  deleteMenuItem: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/menu/items/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  updateCategoryVisibility: (id: string, visible: boolean) =>
    request<{ ok: boolean; visible: boolean }>(
      `/api/admin/menu/categories/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ visible }) },
      true
    ),

  getAdminCustomers: () => request<{ customers: CustomerSummary[] }>('/api/admin/customers', {}, true),

  getAdminReports: () =>
    request<{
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
    }>('/api/admin/reports', {}, true),

  getAdminWebsite: () =>
    request<{
      siteContent: SiteContent;
      settings: StoreSettings;
      gallery: GalleryImage[];
      menuItems: MenuItem[];
    }>('/api/admin/website', {}, true),

  updateAdminWebsite: (payload: { siteContent?: Partial<SiteContent>; contactPatch?: Partial<StoreSettings> }) =>
    request<{ siteContent: SiteContent; settings: StoreSettings }>(
      '/api/admin/website',
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),

  addGalleryImage: (payload: Partial<GalleryImage>) =>
    request<{ image: GalleryImage }>('/api/admin/gallery', { method: 'POST', body: JSON.stringify(payload) }, true),

  deleteGalleryImage: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/gallery/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  getAdminSettings: () => request<{ settings: StoreSettings }>('/api/admin/settings', {}, true),

  updateAdminSettings: (payload: Partial<StoreSettings>) =>
    request<{ settings: StoreSettings }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),
};

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
