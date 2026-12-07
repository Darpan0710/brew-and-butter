import {
  DEMO_ADMIN_DEFAULT,
  INITIAL_CATEGORIES,
  INITIAL_GALLERY,
  INITIAL_MENU_ITEMS,
  INITIAL_SETTINGS,
  INITIAL_SITE_CONTENT,
  buildSeedOrders,
  buildSeedReservations,
} from '../data/seedData';
import {
  formatIstDayLabel,
  getIstDateKey,
  getIstMonthKey,
  shiftIstDateKey,
} from './ist';
import type {
  AdminUser,
  BootstrapPayload,
  CustomizationGroup,
  CustomerSummary,
  FulfilmentType,
  GalleryImage,
  MenuCategory,
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Reservation,
  ReservationStatus,
  SelectedCustomization,
  SiteContent,
  StoreSettings,
} from '../types';

export const DEMO_DB_STORAGE_KEY = 'brew_and_butter_demo_db_v1';
export const DEMO_ADMIN_SESSION_KEY = 'brew_and_butter_demo_admin_session_v1';
export const LEGACY_BOOTSTRAP_CACHE_KEY = 'brew_and_butter_bootstrap_cache_v1';
const DEMO_DB_SCHEMA_VERSION = 1;
const DEMO_SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

interface DemoAdminProfile {
  id: string;
  email: string;
  name: string;
  // Stored strictly for local static-site demo convenience; not production authentication
  password: string;
}

interface DemoDatabaseState {
  version: 1;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  orders: Order[];
  reservations: Reservation[];
  gallery: GalleryImage[];
  siteContent: SiteContent;
  settings: StoreSettings;
  adminProfile: DemoAdminProfile;
}

interface DemoAdminSession {
  adminId: string;
  email: string;
  expiresAt: number;
}

class DemoHttpError extends Error {
  status: number;
  data?: Record<string, unknown>;
  constructor(message: string, status = 400, data?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// Safe storage abstraction that handles SSR, private browsing, and test environments
let memoryFallbackDb: DemoDatabaseState | null = null;
let memoryFallbackSession: DemoAdminSession | null = null;

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return (globalThis as unknown as { localStorage: Storage }).localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function createInitialDemoDb(): DemoDatabaseState {
  return {
    version: 1,
    categories: deepClone(INITIAL_CATEGORIES),
    menuItems: deepClone(INITIAL_MENU_ITEMS),
    orders: deepClone(buildSeedOrders()),
    reservations: deepClone(buildSeedReservations()),
    gallery: deepClone(INITIAL_GALLERY),
    siteContent: deepClone(INITIAL_SITE_CONTENT),
    settings: deepClone(INITIAL_SETTINGS),
    adminProfile: { ...DEMO_ADMIN_DEFAULT },
  };
}

function repairOrMigrateDemoDb(raw: unknown): { state: DemoDatabaseState; repaired: boolean } {
  const defaults = createInitialDemoDb();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { state: defaults, repaired: true };
  }

  const d = raw as Partial<DemoDatabaseState>;
  let repaired = d.version !== DEMO_DB_SCHEMA_VERSION;

  const validCategories =
    Array.isArray(d.categories) &&
    d.categories.length > 0 &&
    d.categories.every((c) => c && typeof c.id === 'string' && typeof c.slug === 'string' && typeof c.name === 'string')
      ? d.categories
      : (repaired = true, defaults.categories);

  const validMenuItems =
    Array.isArray(d.menuItems) &&
    d.menuItems.length > 0 &&
    d.menuItems.every((m) => m && typeof m.id === 'string' && typeof m.categoryId === 'string' && typeof m.name === 'string')
      ? d.menuItems
      : (repaired = true, defaults.menuItems);

  const validGallery =
    Array.isArray(d.gallery) &&
    d.gallery.length > 0 &&
    d.gallery.every((g) => g && typeof g.id === 'string' && typeof g.image === 'string')
      ? d.gallery
      : (repaired = true, defaults.gallery);

  const validOrders = Array.isArray(d.orders) ? d.orders : (repaired = true, defaults.orders);
  const validReservations = Array.isArray(d.reservations)
    ? d.reservations
    : (repaired = true, defaults.reservations);

  const validSiteContent: SiteContent =
    d.siteContent && typeof d.siteContent === 'object' && typeof d.siteContent.heroHeadline === 'string'
      ? {
          ...defaults.siteContent,
          ...d.siteContent,
          seasonalSpecials: Array.isArray(d.siteContent.seasonalSpecials)
            ? d.siteContent.seasonalSpecials
            : defaults.siteContent.seasonalSpecials,
          testimonials: Array.isArray(d.siteContent.testimonials)
            ? d.siteContent.testimonials
            : defaults.siteContent.testimonials,
          featuredItemIds: Array.isArray(d.siteContent.featuredItemIds)
            ? d.siteContent.featuredItemIds
            : defaults.siteContent.featuredItemIds,
          signatureItemIds: Array.isArray(d.siteContent.signatureItemIds)
            ? d.siteContent.signatureItemIds
            : defaults.siteContent.signatureItemIds,
        }
      : (repaired = true, defaults.siteContent);

  const validSettings: StoreSettings =
    d.settings && typeof d.settings === 'object' && typeof d.settings.cafeName === 'string'
      ? {
          ...defaults.settings,
          ...d.settings,
          openingHours: {
            ...defaults.settings.openingHours,
            ...(d.settings.openingHours || {}),
          },
          paymentMethods: {
            ...defaults.settings.paymentMethods,
            ...(d.settings.paymentMethods || {}),
          },
          pickupSlots:
            Array.isArray(d.settings.pickupSlots) && d.settings.pickupSlots.length > 0
              ? d.settings.pickupSlots
              : defaults.settings.pickupSlots,
          deliveryAreas: Array.isArray(d.settings.deliveryAreas)
            ? d.settings.deliveryAreas
            : defaults.settings.deliveryAreas,
          reservationSlots:
            Array.isArray(d.settings.reservationSlots) && d.settings.reservationSlots.length > 0
              ? d.settings.reservationSlots
              : defaults.settings.reservationSlots,
          blockedDates: Array.isArray(d.settings.blockedDates)
            ? d.settings.blockedDates
            : defaults.settings.blockedDates,
        }
      : (repaired = true, defaults.settings);

  const validAdmin: DemoAdminProfile =
    d.adminProfile &&
    typeof d.adminProfile.id === 'string' &&
    typeof d.adminProfile.email === 'string' &&
    typeof d.adminProfile.password === 'string'
      ? d.adminProfile
      : (repaired = true, defaults.adminProfile);

  return {
    state: {
      version: DEMO_DB_SCHEMA_VERSION,
      categories: validCategories,
      menuItems: validMenuItems,
      orders: validOrders,
      reservations: validReservations,
      gallery: validGallery,
      siteContent: validSiteContent,
      settings: validSettings,
      adminProfile: validAdmin,
    },
    repaired,
  };
}

function readDemoDb(): DemoDatabaseState {
  const storage = getSafeStorage();
  if (!storage) {
    if (!memoryFallbackDb) {
      memoryFallbackDb = createInitialDemoDb();
    }
    return memoryFallbackDb;
  }

  // Clean up obsolete pre-migration bootstrap cache key if left over from an earlier deploy
  try {
    storage.removeItem(LEGACY_BOOTSTRAP_CACHE_KEY);
  } catch {
    // ignore
  }

  try {
    const raw = storage.getItem(DEMO_DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const { state, repaired } = repairOrMigrateDemoDb(parsed);
      if (repaired) {
        writeDemoDb(state);
      }
      return state;
    }
  } catch {
    // Corrupted JSON falls back cleanly to initial seed data below
  }

  const seeded = createInitialDemoDb();
  writeDemoDb(seeded);
  return seeded;
}

function writeDemoDb(state: DemoDatabaseState): void {
  memoryFallbackDb = state;
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(DEMO_DB_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function readAdminSession(): DemoAdminSession | null {
  const storage = getSafeStorage();
  if (!storage) {
    if (memoryFallbackSession && memoryFallbackSession.expiresAt > Date.now()) {
      return memoryFallbackSession;
    }
    memoryFallbackSession = null;
    return null;
  }

  try {
    const raw = storage.getItem(DEMO_ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DemoAdminSession>;
    if (
      !parsed ||
      typeof parsed.adminId !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.expiresAt !== 'number' ||
      parsed.expiresAt <= Date.now()
    ) {
      storage.removeItem(DEMO_ADMIN_SESSION_KEY);
      return null;
    }
    return parsed as DemoAdminSession;
  } catch {
    try {
      storage.removeItem(DEMO_ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
    return null;
  }
}

function writeAdminSession(session: DemoAdminSession | null): void {
  memoryFallbackSession = session;
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    if (!session) {
      storage.removeItem(DEMO_ADMIN_SESSION_KEY);
    } else {
      storage.setItem(DEMO_ADMIN_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore
  }
}

function requireDemoAdmin(db: DemoDatabaseState): DemoAdminProfile {
  const session = readAdminSession();
  if (!session) {
    throw new DemoHttpError('Authentication required.', 401);
  }
  if (session.adminId !== db.adminProfile.id) {
    writeAdminSession(null);
    throw new DemoHttpError('Admin account not found.', 401);
  }
  return db.adminProfile;
}

function randomDigits(min: number, maxExclusive: number): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const span = maxExclusive - min;
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return min + (buf[0] % span);
  }
  return min + Math.floor(Math.random() * (maxExclusive - min));
}

function randomHex(byteCount: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(byteCount);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let out = '';
  for (let i = 0; i < byteCount; i++) {
    out += Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, '0');
  }
  return out;
}

function makeUuid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${randomHex(4)}`;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/images/') || trimmed.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const VALID_ORDER_STATUSES: OrderStatus[] = [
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

const VALID_RESERVATION_STATUSES: ReservationStatus[] = [
  'Pending',
  'Confirmed',
  'Cancelled',
  'Completed',
  'No-show',
];

function sortCategories(cats: MenuCategory[]): MenuCategory[] {
  return [...cats].sort((a, b) => a.displayOrder - b.displayOrder);
}

function sortMenuItems(items: MenuItem[], categories: MenuCategory[]): MenuItem[] {
  const orderMap = new Map(categories.map((c) => [c.id, c.displayOrder]));
  return [...items].sort((a, b) => {
    const diff = (orderMap.get(a.categoryId) ?? 99) - (orderMap.get(b.categoryId) ?? 99);
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  });
}

function getBookedGuestsForDate(reservations: Reservation[], date: string): Record<string, number> {
  const map: Record<string, number> = {};
  for (const r of reservations) {
    if (r.date === date && (r.status === 'Pending' || r.status === 'Confirmed')) {
      map[r.timeSlot] = (map[r.timeSlot] || 0) + r.guests;
    }
  }
  return map;
}

function validateCustomizations(raw: unknown): CustomizationGroup[] {
  if (!Array.isArray(raw)) {
    throw new DemoHttpError('Customisations must be an array.', 400);
  }
  const normalized: CustomizationGroup[] = [];
  for (const g of raw) {
    if (!g || typeof g !== 'object') {
      throw new DemoHttpError('Invalid customisation group entry.', 400);
    }
    const grp = g as Record<string, unknown>;
    const id = String(grp.id || '').trim();
    const name = String(grp.name || '').trim();
    const type = grp.type === 'single' ? 'single' : grp.type === 'multiple' ? 'multiple' : null;
    if (!id || !name || !type) {
      throw new DemoHttpError(
        'Each customisation group requires an id, name, and valid type (single or multiple).',
        400
      );
    }
    if (!Array.isArray(grp.options)) {
      throw new DemoHttpError(`Options for "${name}" must be an array.`, 400);
    }
    const opts: CustomizationGroup['options'] = [];
    for (const o of grp.options) {
      if (!o || typeof o !== 'object') {
        throw new DemoHttpError(`Invalid option in "${name}".`, 400);
      }
      const opt = o as Record<string, unknown>;
      const optId = String(opt.id || '').trim();
      const label = String(opt.label || '').trim();
      const priceDelta = Number(opt.priceDelta);
      if (!optId || !label || !Number.isFinite(priceDelta) || priceDelta < 0 || priceDelta > 5000) {
        throw new DemoHttpError(`Invalid option label or price in "${name}".`, 400);
      }
      opts.push({ id: optId, label, priceDelta: Math.round(priceDelta) });
    }
    normalized.push({
      id,
      name,
      type,
      required: Boolean(grp.required),
      options: opts,
    });
  }
  return normalized;
}

const ALLOWED_SETTINGS_KEYS = new Set([
  'cafeName',
  'tagline',
  'address',
  'phone',
  'email',
  'openingHours',
  'prepTimeMinutes',
  'taxRatePercent',
  'pickupEnabled',
  'pickupSlots',
  'deliveryEnabled',
  'deliveryFeeDefault',
  'deliveryAreas',
  'paymentMethods',
  'reservationSlots',
  'maxGuestsPerSlot',
  'maxPartySize',
  'blockedDates',
]);

function validateSettingsPatch(incomingRaw: unknown, current: StoreSettings): StoreSettings {
  if (!incomingRaw || typeof incomingRaw !== 'object' || Array.isArray(incomingRaw)) {
    throw new DemoHttpError('Settings payload must be a JSON object.', 400);
  }
  const incoming = incomingRaw as Record<string, unknown>;
  const unexpected = Object.keys(incoming).filter((k) => !ALLOWED_SETTINGS_KEYS.has(k));
  if (unexpected.length > 0) {
    throw new DemoHttpError(`Unsupported settings field(s): ${unexpected.join(', ')}`, 400);
  }

  const next: StoreSettings = {
    ...current,
    openingHours: { ...current.openingHours },
    paymentMethods: { ...current.paymentMethods },
    pickupSlots: [...current.pickupSlots],
    deliveryAreas: current.deliveryAreas.map((a) => ({ ...a })),
    reservationSlots: [...current.reservationSlots],
    blockedDates: [...current.blockedDates],
  };

  if (incoming.cafeName !== undefined) {
    if (typeof incoming.cafeName !== 'string' || incoming.cafeName.trim().length < 2 || incoming.cafeName.trim().length > 80) {
      throw new DemoHttpError('Cafe name must be 2–80 characters.', 400);
    }
    next.cafeName = incoming.cafeName.trim();
  }
  if (incoming.tagline !== undefined) {
    if (typeof incoming.tagline !== 'string' || incoming.tagline.trim().length < 2 || incoming.tagline.trim().length > 140) {
      throw new DemoHttpError('Tagline must be 2–140 characters.', 400);
    }
    next.tagline = incoming.tagline.trim();
  }
  if (incoming.address !== undefined) {
    if (typeof incoming.address !== 'string' || incoming.address.trim().length < 5 || incoming.address.trim().length > 240) {
      throw new DemoHttpError('Address must be 5–240 characters.', 400);
    }
    next.address = incoming.address.trim();
  }
  if (incoming.phone !== undefined) {
    if (typeof incoming.phone !== 'string' || !/^[0-9+\-()\s]{6,20}$/.test(incoming.phone.trim())) {
      throw new DemoHttpError('Contact phone must be a valid 6–20 character phone number.', 400);
    }
    next.phone = incoming.phone.trim();
  }
  if (incoming.email !== undefined) {
    if (typeof incoming.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(incoming.email.trim())) {
      throw new DemoHttpError('Contact email must be a valid email address.', 400);
    }
    next.email = incoming.email.trim();
  }
  if (incoming.openingHours !== undefined) {
    if (!incoming.openingHours || typeof incoming.openingHours !== 'object' || Array.isArray(incoming.openingHours)) {
      throw new DemoHttpError('openingHours must be an object.', 400);
    }
    const oh = incoming.openingHours as Record<string, unknown>;
    if (oh.weekdays !== undefined) {
      if (typeof oh.weekdays !== 'string' || !oh.weekdays.trim()) {
        throw new DemoHttpError('Weekday opening hours must be a non-empty string.', 400);
      }
      next.openingHours.weekdays = oh.weekdays.trim().slice(0, 100);
    }
    if (oh.weekends !== undefined) {
      if (typeof oh.weekends !== 'string' || !oh.weekends.trim()) {
        throw new DemoHttpError('Weekend opening hours must be a non-empty string.', 400);
      }
      next.openingHours.weekends = oh.weekends.trim().slice(0, 100);
    }
  }
  if (incoming.prepTimeMinutes !== undefined) {
    const v = Number(incoming.prepTimeMinutes);
    if (typeof incoming.prepTimeMinutes !== 'number' || !Number.isInteger(v) || v < 5 || v > 180) {
      throw new DemoHttpError('Preparation time must be an integer between 5 and 180 minutes.', 400);
    }
    next.prepTimeMinutes = v;
  }
  if (incoming.taxRatePercent !== undefined) {
    const v = Number(incoming.taxRatePercent);
    if (typeof incoming.taxRatePercent !== 'number' || !Number.isFinite(v) || v < 0 || v > 28) {
      throw new DemoHttpError('GST tax rate must be a number between 0 and 28.', 400);
    }
    next.taxRatePercent = v;
  }
  if (incoming.pickupEnabled !== undefined) {
    if (typeof incoming.pickupEnabled !== 'boolean') throw new DemoHttpError('pickupEnabled must be a boolean.', 400);
    next.pickupEnabled = incoming.pickupEnabled;
  }
  if (incoming.deliveryEnabled !== undefined) {
    if (typeof incoming.deliveryEnabled !== 'boolean') throw new DemoHttpError('deliveryEnabled must be a boolean.', 400);
    next.deliveryEnabled = incoming.deliveryEnabled;
  }
  if (incoming.deliveryFeeDefault !== undefined) {
    const v = Number(incoming.deliveryFeeDefault);
    if (typeof incoming.deliveryFeeDefault !== 'number' || !Number.isFinite(v) || v < 0 || v > 5000) {
      throw new DemoHttpError('Default delivery fee must be between 0 and 5000.', 400);
    }
    next.deliveryFeeDefault = Math.round(v);
  }
  if (incoming.pickupSlots !== undefined) {
    if (!Array.isArray(incoming.pickupSlots) || incoming.pickupSlots.some((s) => typeof s !== 'string' || !s.trim())) {
      throw new DemoHttpError('pickupSlots must be an array of non-empty time strings.', 400);
    }
    next.pickupSlots = Array.from(new Set(incoming.pickupSlots.map((s) => s.trim())));
  }
  if (incoming.reservationSlots !== undefined) {
    if (!Array.isArray(incoming.reservationSlots) || incoming.reservationSlots.some((s) => typeof s !== 'string' || !s.trim())) {
      throw new DemoHttpError('reservationSlots must be an array of non-empty time strings.', 400);
    }
    next.reservationSlots = Array.from(new Set(incoming.reservationSlots.map((s) => s.trim())));
  }
  if (incoming.deliveryAreas !== undefined) {
    if (!Array.isArray(incoming.deliveryAreas)) throw new DemoHttpError('deliveryAreas must be an array.', 400);
    next.deliveryAreas = incoming.deliveryAreas.map((a) => {
      if (!a || typeof a !== 'object') throw new DemoHttpError('Invalid delivery area entry.', 400);
      const area = a as Record<string, unknown>;
      if (typeof area.name !== 'string' || !area.name.trim()) {
        throw new DemoHttpError('Delivery area name must be non-empty.', 400);
      }
      if (typeof area.fee !== 'number' || !Number.isFinite(area.fee) || area.fee < 0 || area.fee > 5000) {
        throw new DemoHttpError(`Delivery fee for ${area.name} must be between 0 and 5000.`, 400);
      }
      return { name: area.name.trim(), fee: Math.round(area.fee) };
    });
  }
  if (incoming.paymentMethods !== undefined) {
    if (!incoming.paymentMethods || typeof incoming.paymentMethods !== 'object') {
      throw new DemoHttpError('paymentMethods must be an object.', 400);
    }
    const pm = incoming.paymentMethods as Record<string, unknown>;
    for (const k of ['onlineDemo', 'cashPickup', 'upiCafe', 'cashDelivery'] as const) {
      if (pm[k] !== undefined) {
        if (typeof pm[k] !== 'boolean') throw new DemoHttpError(`paymentMethods.${k} must be a boolean.`, 400);
        next.paymentMethods[k] = pm[k] as boolean;
      }
    }
  }
  if (incoming.maxGuestsPerSlot !== undefined) {
    const v = Number(incoming.maxGuestsPerSlot);
    if (typeof incoming.maxGuestsPerSlot !== 'number' || !Number.isInteger(v) || v < 1 || v > 200) {
      throw new DemoHttpError('maxGuestsPerSlot must be an integer between 1 and 200.', 400);
    }
    next.maxGuestsPerSlot = v;
  }
  if (incoming.maxPartySize !== undefined) {
    const v = Number(incoming.maxPartySize);
    if (typeof incoming.maxPartySize !== 'number' || !Number.isInteger(v) || v < 1 || v > 50) {
      throw new DemoHttpError('maxPartySize must be an integer between 1 and 50.', 400);
    }
    next.maxPartySize = v;
  }
  if (next.maxPartySize > next.maxGuestsPerSlot) {
    throw new DemoHttpError('maxPartySize cannot exceed maxGuestsPerSlot.', 400);
  }
  if (incoming.blockedDates !== undefined) {
    if (
      !Array.isArray(incoming.blockedDates) ||
      incoming.blockedDates.some((d) => typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.trim()))
    ) {
      throw new DemoHttpError('blockedDates must be an array of YYYY-MM-DD strings.', 400);
    }
    next.blockedDates = Array.from(new Set(incoming.blockedDates.map((d) => d.trim()))).sort();
  }

  return next;
}

export const demoStore = {
  // ---------- Demo Data Reset (for local testing) ----------
  async resetDemoData(): Promise<BootstrapPayload> {
    const fresh = createInitialDemoDb();
    writeDemoDb(fresh);
    writeAdminSession(null);
    return this.getBootstrap();
  },

  // ---------- Public Storefront ----------
  async getBootstrap(): Promise<BootstrapPayload> {
    const db = readDemoDb();
    const visibleCategories = sortCategories(db.categories).filter((c) => c.visible);
    const visibleIds = new Set(visibleCategories.map((c) => c.id));
    const visibleItems = sortMenuItems(
      db.menuItems.filter((m) => visibleIds.has(m.categoryId)),
      visibleCategories
    );
    const gallery = [...db.gallery].sort((a, b) => a.displayOrder - b.displayOrder);

    return deepClone({
      categories: visibleCategories,
      menuItems: visibleItems,
      siteContent: db.siteContent,
      settings: db.settings,
      gallery,
    });
  },

  async getReservationAvailability(dateRaw: string) {
    const date = String(dateRaw || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new DemoHttpError('Valid YYYY-MM-DD date is required.', 400);
    }
    const db = readDemoDb();
    const { settings } = db;
    const today = getIstDateKey();
    const isPast = date < today;
    const isBlocked = settings.blockedDates.includes(date);
    const bookedMap = getBookedGuestsForDate(db.reservations, date);

    const slots = settings.reservationSlots.map((slot) => {
      const booked = bookedMap[slot] || 0;
      const remaining = Math.max(0, settings.maxGuestsPerSlot - booked);
      return {
        timeSlot: slot,
        bookedGuests: booked,
        remainingGuests: isPast || isBlocked ? 0 : remaining,
        available: !isPast && !isBlocked && remaining > 0,
      };
    });

    return {
      date,
      isPast,
      isBlocked,
      maxGuestsPerSlot: settings.maxGuestsPerSlot,
      maxPartySize: settings.maxPartySize,
      slots,
    };
  },

  async createReservation(payload: {
    customerName: string;
    customerPhone: string;
    date: string;
    timeSlot: string;
    guests: number;
    specialRequests?: string;
  }): Promise<{ reservation: Reservation }> {
    const name = String(payload.customerName || '').trim();
    const phone = String(payload.customerPhone || '').replace(/\s+/g, '').trim();
    const dateStr = String(payload.date || '').trim();
    const slot = String(payload.timeSlot || '').trim();
    const guestCount = Number(payload.guests);

    if (name.length < 2) throw new DemoHttpError('Please enter your full name.', 400);
    if (!/^[0-9+\-()]{8,15}$/.test(phone)) {
      throw new DemoHttpError('Please enter a valid contact phone number (8–15 digits).', 400);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new DemoHttpError('Please choose a valid reservation date.', 400);
    }

    const db = readDemoDb();
    const { settings } = db;
    const today = getIstDateKey();
    if (dateStr < today) throw new DemoHttpError('Past dates cannot be reserved.', 400);
    if (settings.blockedDates.includes(dateStr)) {
      throw new DemoHttpError('Brew & Butter is unavailable for online bookings on that date.', 400);
    }
    if (!settings.reservationSlots.includes(slot)) {
      throw new DemoHttpError('Selected time slot is not available.', 400);
    }
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > settings.maxPartySize) {
      throw new DemoHttpError(`Party size must be between 1 and ${settings.maxPartySize} guests.`, 400);
    }

    const bookedMap = getBookedGuestsForDate(db.reservations, dateStr);
    const alreadyBooked = bookedMap[slot] || 0;
    if (alreadyBooked + guestCount > settings.maxGuestsPerSlot) {
      const left = Math.max(0, settings.maxGuestsPerSlot - alreadyBooked);
      throw new DemoHttpError(
        left === 0
          ? 'This time slot is fully booked. Please choose another slot.'
          : `Only ${left} guest seat(s) remain for ${slot}. Please adjust guests or choose another slot.`,
        409
      );
    }

    const existingRefs = new Set(db.reservations.map((r) => r.bookingRef));
    let bookingRef = '';
    for (let i = 0; i < 20; i++) {
      const candidate = `BB-RES-${randomDigits(1000, 10000)}`;
      if (!existingRefs.has(candidate)) {
        bookingRef = candidate;
        break;
      }
    }
    if (!bookingRef) {
      bookingRef = `BB-RES-${randomHex(3).toUpperCase()}`;
    }

    const now = new Date().toISOString();
    const reservation: Reservation = {
      id: makeUuid('res'),
      bookingRef,
      customerName: name,
      customerPhone: phone,
      date: dateStr,
      timeSlot: slot,
      guests: guestCount,
      specialRequests: String(payload.specialRequests || '').trim().slice(0, 400) || undefined,
      status: 'Pending',
      isSeeded: false,
      createdAt: now,
      updatedAt: now,
    };

    db.reservations = [reservation, ...db.reservations];
    writeDemoDb(db);
    return { reservation: deepClone(reservation) };
  },

  async createOrder(payload: Record<string, unknown>): Promise<{ order: Order }> {
    const db = readDemoDb();
    const { settings } = db;

    const name = String(payload.customerName || '').trim();
    const phone = String(payload.customerPhone || '').replace(/\s+/g, '').trim();
    const email = String(payload.customerEmail || '').trim();
    const fulfilment: FulfilmentType = payload.fulfilmentType === 'delivery' ? 'delivery' : 'pickup';
    const method = String(payload.paymentMethod || '') as PaymentMethod;
    const simulationOutcome = payload.simulationOutcome;
    const rawItems = payload.items;

    if (name.length < 2) throw new DemoHttpError('Please enter your full name.', 400);
    if (!/^[0-9+\-()]{8,15}$/.test(phone)) {
      throw new DemoHttpError('Please enter a valid phone number.', 400);
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new DemoHttpError('Please enter a valid email address or leave it blank.', 400);
    }
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      throw new DemoHttpError('Your cart is empty.', 400);
    }

    let deliveryFee = 0;
    let validatedPickupSlot: string | undefined;
    let validatedDeliveryArea: string | undefined;
    let validatedDeliveryAddress: string | undefined;

    if (fulfilment === 'delivery') {
      if (!settings.deliveryEnabled) {
        throw new DemoHttpError('Delivery is currently disabled. Please choose café pickup.', 400);
      }
      const addr = String(payload.deliveryAddress || '').trim();
      if (addr.length < 8) {
        throw new DemoHttpError('Please provide a complete delivery address.', 400);
      }
      const areaObj = settings.deliveryAreas.find((a) => a.name === payload.deliveryArea);
      if (!areaObj) {
        throw new DemoHttpError('Please select a supported Ahmedabad delivery area.', 400);
      }
      validatedDeliveryAddress = addr;
      validatedDeliveryArea = areaObj.name;
      deliveryFee = areaObj.fee;
    } else {
      if (!settings.pickupEnabled) {
        throw new DemoHttpError('Pickup ordering is currently unavailable.', 400);
      }
      const slot = String(payload.pickupTimeSlot || '').trim();
      if (!slot || (slot !== 'ASAP' && !settings.pickupSlots.includes(slot))) {
        throw new DemoHttpError('Please select an available pickup time slot.', 400);
      }
      validatedPickupSlot = slot === 'ASAP' ? `ASAP (~${settings.prepTimeMinutes} mins)` : slot;
    }

    if (method === 'online_demo' && !settings.paymentMethods.onlineDemo) {
      throw new DemoHttpError('Online demo payment is currently disabled.', 400);
    }
    if (method === 'cash_pickup' && (!settings.paymentMethods.cashPickup || fulfilment !== 'pickup')) {
      throw new DemoHttpError('Cash at pickup is not available for this fulfilment mode.', 400);
    }
    if (method === 'upi_cafe' && (!settings.paymentMethods.upiCafe || fulfilment !== 'pickup')) {
      throw new DemoHttpError('UPI at café is only available for pickup orders.', 400);
    }
    if (method === 'cash_delivery' && (!settings.paymentMethods.cashDelivery || fulfilment !== 'delivery')) {
      throw new DemoHttpError('Cash on delivery is only available when delivery is selected.', 400);
    }
    if (!['online_demo', 'cash_pickup', 'upi_cafe', 'cash_delivery'].includes(method)) {
      throw new DemoHttpError('Please select a valid payment method.', 400);
    }

    if (method === 'online_demo') {
      if (simulationOutcome === 'failed') {
        throw new DemoHttpError(
          'Simulated demo payment failed. No order was confirmed or charged. You may retry or switch payment methods.',
          402,
          { simulationOutcome: 'failed' }
        );
      }
      if (simulationOutcome === 'cancelled') {
        throw new DemoHttpError(
          'Simulated demo payment was cancelled before completion. Your cart remains intact.',
          400,
          { simulationOutcome: 'cancelled' }
        );
      }
      if (simulationOutcome !== 'success') {
        throw new DemoHttpError('Please complete the simulated online payment step.', 400);
      }
    }

    // Authoritative pricing calculation from stored menuItems (never trusts client totals)
    const menuMap = new Map(db.menuItems.map((m) => [m.id, m]));
    const verifiedItems: OrderItem[] = [];
    let subtotal = 0;

    for (const entry of rawItems) {
      const rawItem = entry as Record<string, unknown>;
      const dbItem = menuMap.get(String(rawItem.menuItemId || ''));
      if (!dbItem) {
        throw new DemoHttpError('One or more items in your cart are no longer on the menu.', 400);
      }
      if (!dbItem.available) {
        throw new DemoHttpError(`${dbItem.name} is currently sold out. Please remove it from your cart.`, 400);
      }
      const qty = Number(rawItem.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 25) {
        throw new DemoHttpError(`Invalid quantity for ${dbItem.name}.`, 400);
      }

      const selectedCustomizations: SelectedCustomization[] = [];
      let addonTotal = 0;
      const rawSelected = Array.isArray(rawItem.selectedCustomizations) ? rawItem.selectedCustomizations : [];
      for (const selRaw of rawSelected) {
        const sel = selRaw as Record<string, unknown>;
        const group = dbItem.customizations.find((g) => g.id === sel.groupId);
        if (!group) continue;
        const opt = group.options.find((o) => o.id === sel.optionId);
        if (!opt) continue;
        addonTotal += opt.priceDelta;
        selectedCustomizations.push({
          groupId: group.id,
          groupName: group.name,
          optionId: opt.id,
          optionLabel: opt.label,
          priceDelta: opt.priceDelta,
        });
      }

      const unitPrice = dbItem.price + addonTotal;
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      verifiedItems.push({
        menuItemId: dbItem.id,
        name: dbItem.name,
        categoryId: dbItem.categoryId,
        basePrice: dbItem.price,
        unitPrice,
        quantity: qty,
        lineTotal,
        selectedCustomizations,
      });
    }

    const taxAmount = Math.round((subtotal * settings.taxRatePercent) / 100);
    const total = subtotal + taxAmount + deliveryFee;

    const existingNums = new Set(db.orders.map((o) => o.orderNumber));
    let orderNumber = '';
    for (let i = 0; i < 20; i++) {
      const candidate = `BB-${randomDigits(3000, 10000)}`;
      if (!existingNums.has(candidate)) {
        orderNumber = candidate;
        break;
      }
    }
    if (!orderNumber) {
      orderNumber = `BB-${randomHex(3).toUpperCase()}`;
    }

    const now = new Date().toISOString();
    const lookupToken = randomHex(10);
    const paymentStatus: PaymentStatus = method === 'online_demo' ? 'Paid (Demo)' : 'Unpaid';
    const initialNote =
      method === 'online_demo'
        ? 'Simulated demo online payment succeeded'
        : method === 'upi_cafe'
          ? 'UPI payment pending at café counter'
          : method === 'cash_delivery'
            ? 'Cash on delivery — unpaid until collected'
            : 'Cash at pickup — unpaid until collected';

    const order: Order = {
      id: makeUuid('ord'),
      orderNumber,
      lookupToken,
      customerName: name,
      customerPhone: phone,
      customerEmail: email || undefined,
      fulfilmentType: fulfilment,
      pickupTimeSlot: validatedPickupSlot,
      deliveryAddress: validatedDeliveryAddress,
      deliveryArea: validatedDeliveryArea,
      paymentMethod: method,
      paymentStatus,
      status: 'New order',
      items: verifiedItems,
      subtotal,
      taxAmount,
      deliveryFee,
      total,
      estimatedPrepMinutes: settings.prepTimeMinutes,
      notes: String(payload.notes || '').trim().slice(0, 300) || undefined,
      isSeeded: false,
      createdAt: now,
      updatedAt: now,
      statusHistory: [{ status: 'New order', timestamp: now, note: initialNote }],
    };

    db.orders = [order, ...db.orders];
    writeDemoDb(db);
    return { order: deepClone(order) };
  },

  async trackOrder(orderNumberRaw: string, tokenRaw: string): Promise<{ order: Order }> {
    const orderNumber = String(orderNumberRaw || '').trim().toUpperCase();
    const token = String(tokenRaw || '').trim();
    if (!orderNumber || !token) {
      throw new DemoHttpError('Both Order Number and Secure Lookup Token are required.', 400);
    }
    const db = readDemoDb();
    const found = db.orders.find(
      (o) => o.orderNumber.toUpperCase() === orderNumber && o.lookupToken === token
    );
    if (!found) {
      throw new DemoHttpError(
        'No matching order found. Please check both your Order Number and Secure Lookup Token.',
        404
      );
    }
    return { order: deepClone(found) };
  },

  // ---------- Demo-Only Admin Authentication ----------
  async adminLogin(emailRaw: string, passwordRaw: string): Promise<{ admin: AdminUser }> {
    const email = String(emailRaw || '').trim().toLowerCase();
    const password = String(passwordRaw || '').trim();
    if (!email || !password) {
      throw new DemoHttpError('Email and password are required.', 400);
    }

    const db = readDemoDb();
    if (db.adminProfile.email.toLowerCase() !== email || db.adminProfile.password !== password) {
      throw new DemoHttpError('Invalid admin email or password.', 401);
    }

    writeAdminSession({
      adminId: db.adminProfile.id,
      email: db.adminProfile.email,
      expiresAt: Date.now() + DEMO_SESSION_TTL_MS,
    });

    return {
      admin: {
        id: db.adminProfile.id,
        email: db.adminProfile.email,
        name: db.adminProfile.name,
      },
    };
  },

  async adminLogout(): Promise<{ ok: boolean }> {
    writeAdminSession(null);
    return { ok: true };
  },

  async adminMe(): Promise<{ admin: AdminUser }> {
    const db = readDemoDb();
    const admin = requireDemoAdmin(db);
    return {
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
      },
    };
  },

  async updateAdminAccount(payload: {
    name: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<{ admin: AdminUser }> {
    const db = readDemoDb();
    const admin = requireDemoAdmin(db);
    const cleanName = String(payload.name || '').trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      throw new DemoHttpError('Display name must be between 2 and 80 characters.', 400);
    }

    if (payload.newPassword) {
      if (typeof payload.newPassword !== 'string' || payload.newPassword.length < 8) {
        throw new DemoHttpError('New password must be at least 8 characters.', 400);
      }
      if (String(payload.currentPassword || '') !== admin.password) {
        throw new DemoHttpError('Current password is incorrect.', 400);
      }
      admin.password = payload.newPassword;
    }

    admin.name = cleanName;
    writeDemoDb(db);
    return { admin: { id: admin.id, email: admin.email, name: admin.name } };
  },

  // ---------- Protected Admin Modules ----------
  async getAdminDashboard() {
    const db = readDemoDb();
    requireDemoAdmin(db);

    const orders = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const reservations = [...db.reservations].sort((a, b) =>
      b.date !== a.date ? b.date.localeCompare(a.date) : a.timeSlot.localeCompare(b.timeSlot)
    );
    const today = getIstDateKey();

    const todaysOrders = orders.filter((o) => getIstDateKey(o.createdAt) === today);
    const todaysReservations = reservations.filter((r) => r.date === today);
    const pendingOrders = orders.filter((o) =>
      ['Pending payment', 'New order', 'Accepted', 'Preparing'].includes(o.status)
    );
    const activeOrders = orders.filter((o) => !['Cancelled', 'Rejected', 'Refunded'].includes(o.status));
    const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const liveRevenue = activeOrders.filter((o) => !o.isSeeded).reduce((sum, o) => sum + o.total, 0);
    const seededRevenue = activeOrders.filter((o) => o.isSeeded).reduce((sum, o) => sum + o.total, 0);

    const productCounts = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const o of activeOrders) {
      for (const item of o.items) {
        const cur = productCounts.get(item.menuItemId) || { name: item.name, quantity: 0, revenue: 0 };
        cur.quantity += item.quantity;
        cur.revenue += item.lineTotal;
        productCounts.set(item.menuItemId, cur);
      }
    }
    const popularProducts = Array.from(productCounts.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    const dailySales: Array<{ date: string; label: string; revenue: number; orders: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const key = shiftIstDateKey(today, -i);
      const dayOrders = activeOrders.filter((o) => getIstDateKey(o.createdAt) === key);
      dailySales.push({
        date: key,
        label: formatIstDayLabel(key, { weekday: 'short', day: 'numeric' }),
        revenue: dayOrders.reduce((s, o) => s + o.total, 0),
        orders: dayOrders.length,
      });
    }

    return {
      metrics: {
        todaysOrdersCount: todaysOrders.length,
        todaysReservationsCount: todaysReservations.length,
        totalRevenue,
        liveRevenue,
        seededRevenue,
        pendingOrdersCount: pendingOrders.length,
        liveOrdersCount: orders.filter((o) => !o.isSeeded).length,
        seededOrdersCount: orders.filter((o) => o.isSeeded).length,
      },
      popularProducts,
      recentOrders: deepClone(orders.slice(0, 6)),
      upcomingReservations: deepClone(
        reservations.filter((r) => r.date >= today && ['Pending', 'Confirmed'].includes(r.status)).slice(0, 6)
      ),
      dailySales,
    };
  },

  async getAdminOrders(): Promise<{ orders: Order[] }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const orders = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { orders: deepClone(orders) };
  },

  async updateOrderStatus(id: string, nextStatus: OrderStatus, note?: string): Promise<{ order: Order }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new DemoHttpError('Order not found.', 404);
    if (!VALID_ORDER_STATUSES.includes(nextStatus)) {
      throw new DemoHttpError('Invalid order status.', 400);
    }
    if (nextStatus === 'Out for delivery' && order.fulfilmentType !== 'delivery') {
      throw new DemoHttpError('Pickup orders cannot be marked Out for delivery.', 400);
    }
    if (nextStatus === 'Ready for pickup' && order.fulfilmentType !== 'pickup') {
      throw new DemoHttpError('Delivery orders use Out for delivery rather than Ready for pickup.', 400);
    }
    if (nextStatus === 'Refunded' && order.paymentStatus !== 'Paid (Demo)') {
      throw new DemoHttpError('Only paid orders can be marked as Refunded.', 400);
    }

    const now = new Date().toISOString();
    order.status = nextStatus;
    order.updatedAt = now;
    if (nextStatus === 'Refunded') {
      order.paymentStatus = 'Refunded (Demo)';
    }
    order.statusHistory = [
      ...order.statusHistory,
      {
        status: nextStatus,
        timestamp: now,
        note: note?.trim() || (nextStatus === 'Refunded' ? 'Simulated demo refund initiated by staff' : undefined),
      },
    ];
    writeDemoDb(db);
    return { order: deepClone(order) };
  },

  async updateOrderPayment(id: string, action: 'mark_paid' | 'refund_demo'): Promise<{ order: Order }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new DemoHttpError('Order not found.', 404);

    const now = new Date().toISOString();
    if (action === 'mark_paid') {
      order.paymentStatus = 'Paid (Demo)';
      order.updatedAt = now;
      order.statusHistory = [
        ...order.statusHistory,
        { status: order.status, timestamp: now, note: 'Cash / counter payment marked received by staff' },
      ];
      writeDemoDb(db);
      return { order: deepClone(order) };
    }

    if (action === 'refund_demo') {
      if (order.paymentStatus !== 'Paid (Demo)') {
        throw new DemoHttpError('Only paid orders can be refunded.', 400);
      }
      order.paymentStatus = 'Refunded (Demo)';
      order.status = 'Refunded';
      order.updatedAt = now;
      order.statusHistory = [
        ...order.statusHistory,
        { status: 'Refunded', timestamp: now, note: 'Simulated demo refund processed by admin' },
      ];
      writeDemoDb(db);
      return { order: deepClone(order) };
    }

    throw new DemoHttpError('Unknown payment action.', 400);
  },

  async getAdminReservations(): Promise<{ reservations: Reservation[]; settings: StoreSettings }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const reservations = [...db.reservations].sort((a, b) =>
      b.date !== a.date ? b.date.localeCompare(a.date) : a.timeSlot.localeCompare(b.timeSlot)
    );
    return { reservations: deepClone(reservations), settings: deepClone(db.settings) };
  },

  async updateReservationStatus(id: string, status: ReservationStatus): Promise<{ reservation: Reservation }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    if (!VALID_RESERVATION_STATUSES.includes(status)) {
      throw new DemoHttpError('Invalid reservation status.', 400);
    }
    const resv = db.reservations.find((r) => r.id === id);
    if (!resv) throw new DemoHttpError('Reservation not found.', 404);
    resv.status = status;
    resv.updatedAt = new Date().toISOString();
    writeDemoDb(db);
    return { reservation: deepClone(resv) };
  },

  async getAdminMenu(): Promise<{ categories: MenuCategory[]; menuItems: MenuItem[] }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const categories = sortCategories(db.categories);
    const menuItems = sortMenuItems(db.menuItems, categories);
    return { categories: deepClone(categories), menuItems: deepClone(menuItems) };
  },

  async createMenuItem(payload: Partial<MenuItem>): Promise<{ item: MenuItem }> {
    const db = readDemoDb();
    requireDemoAdmin(db);

    const name = String(payload.name || '').trim();
    const categoryId = String(payload.categoryId || '').trim();
    const price = Number(payload.price);
    const description = String(payload.description || '').trim();
    const image = String(payload.image || '/images/menu/cappuccino.webp').trim();

    if (name.length < 2) throw new DemoHttpError('Product name is required.', 400);
    if (!categoryId || !db.categories.some((c) => c.id === categoryId)) {
      throw new DemoHttpError('Selected menu category does not exist.', 400);
    }
    if (!Number.isFinite(price) || price <= 0) {
      throw new DemoHttpError('Valid positive price is required.', 400);
    }
    if (!isSafeImageUrl(image)) {
      throw new DemoHttpError('Image must be a local /images/... path or valid https:// URL.', 400);
    }

    const customizations =
      payload.customizations !== undefined ? validateCustomizations(payload.customizations) : [];
    const slugBase = slugify(name) || 'item';

    const item: MenuItem = {
      id: `item-${slugBase}-${randomHex(3)}`,
      categoryId,
      name,
      slug: slugBase,
      price: Math.round(price),
      description: description || '100% vegetarian & eggless house specialty.',
      image,
      available: payload.available !== false,
      featured: Boolean(payload.featured),
      signature: Boolean(payload.signature),
      isVegetarian: true,
      isEggless: true,
      dietaryNote: String(payload.dietaryNote || '100% Vegetarian · Eggless').trim(),
      customizations,
    };

    db.menuItems = [...db.menuItems, item];
    writeDemoDb(db);
    return { item: deepClone(item) };
  },

  async updateMenuItem(id: string, payload: Partial<MenuItem>): Promise<{ item: MenuItem }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const idx = db.menuItems.findIndex((m) => m.id === id);
    if (idx === -1) throw new DemoHttpError('Product not found.', 404);
    const existing = db.menuItems[idx];

    const name = payload.name !== undefined ? String(payload.name).trim() : existing.name;
    const categoryId =
      payload.categoryId !== undefined ? String(payload.categoryId).trim() : existing.categoryId;
    const price = payload.price !== undefined ? Number(payload.price) : existing.price;
    const image = payload.image !== undefined ? String(payload.image).trim() : existing.image;

    if (name.length < 2) throw new DemoHttpError('Product name is required.', 400);
    if (!categoryId || !db.categories.some((c) => c.id === categoryId)) {
      throw new DemoHttpError('Selected menu category does not exist.', 400);
    }
    if (!Number.isFinite(price) || price <= 0) {
      throw new DemoHttpError('Valid positive price is required.', 400);
    }
    if (!isSafeImageUrl(image)) {
      throw new DemoHttpError('Image must be a local /images/... path or valid https:// URL.', 400);
    }

    const customizations =
      payload.customizations !== undefined
        ? validateCustomizations(payload.customizations)
        : existing.customizations;

    const updated: MenuItem = {
      ...existing,
      categoryId,
      name,
      slug: slugify(name) || existing.slug,
      price: Math.round(price),
      description:
        payload.description !== undefined ? String(payload.description).trim() : existing.description,
      image,
      available: payload.available !== undefined ? Boolean(payload.available) : existing.available,
      featured: payload.featured !== undefined ? Boolean(payload.featured) : existing.featured,
      signature: payload.signature !== undefined ? Boolean(payload.signature) : existing.signature,
      dietaryNote:
        payload.dietaryNote !== undefined ? String(payload.dietaryNote).trim() : existing.dietaryNote,
      customizations,
    };

    db.menuItems[idx] = updated;
    writeDemoDb(db);
    return { item: deepClone(updated) };
  },

  async deleteMenuItem(id: string): Promise<{ ok: boolean }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const before = db.menuItems.length;
    db.menuItems = db.menuItems.filter((m) => m.id !== id);
    if (db.menuItems.length === before) throw new DemoHttpError('Product not found.', 404);
    writeDemoDb(db);
    return { ok: true };
  },

  async updateCategoryVisibility(id: string, visible: boolean): Promise<{ ok: boolean; visible: boolean }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const cat = db.categories.find((c) => c.id === id);
    if (!cat) throw new DemoHttpError('Category not found.', 404);
    cat.visible = Boolean(visible);
    writeDemoDb(db);
    return { ok: true, visible: cat.visible };
  },

  async getAdminCustomers(): Promise<{ customers: CustomerSummary[] }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const map = new Map<string, CustomerSummary>();

    for (const o of db.orders) {
      const key = o.customerPhone;
      const cur = map.get(key) || {
        phone: key,
        name: o.customerName,
        email: o.customerEmail,
        totalOrders: 0,
        totalSpent: 0,
        totalReservations: 0,
        lastActivity: o.createdAt,
        isSeededOnly: true,
        orders: [],
        reservations: [],
      };
      cur.totalOrders += 1;
      if (!['Cancelled', 'Rejected', 'Refunded'].includes(o.status)) {
        cur.totalSpent += o.total;
      }
      if (o.customerEmail && !cur.email) cur.email = o.customerEmail;
      if (!o.isSeeded) cur.isSeededOnly = false;
      if (o.createdAt > cur.lastActivity) {
        cur.lastActivity = o.createdAt;
        cur.name = o.customerName;
      }
      cur.orders.push({
        id: o.id,
        orderNumber: o.orderNumber,
        total: o.total,
        status: o.status,
        createdAt: o.createdAt,
        isSeeded: o.isSeeded,
      });
      map.set(key, cur);
    }

    for (const r of db.reservations) {
      const key = r.customerPhone;
      const cur = map.get(key) || {
        phone: key,
        name: r.customerName,
        totalOrders: 0,
        totalSpent: 0,
        totalReservations: 0,
        lastActivity: r.createdAt,
        isSeededOnly: true,
        orders: [],
        reservations: [],
      };
      cur.totalReservations += 1;
      if (!r.isSeeded) cur.isSeededOnly = false;
      if (r.createdAt > cur.lastActivity) {
        cur.lastActivity = r.createdAt;
        cur.name = r.customerName;
      }
      cur.reservations.push({
        id: r.id,
        bookingRef: r.bookingRef,
        date: r.date,
        timeSlot: r.timeSlot,
        guests: r.guests,
        status: r.status,
        isSeeded: r.isSeeded,
      });
      map.set(key, cur);
    }

    const customers = Array.from(map.values()).sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));
    return { customers: deepClone(customers) };
  },

  async getAdminReports() {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const { orders, reservations, categories } = db;
    const catNameById = new Map(categories.map((c) => [c.id, c.name]));

    const validOrders = orders.filter((o) => !['Cancelled', 'Rejected', 'Refunded'].includes(o.status));
    const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
    const seededRevenue = validOrders.filter((o) => o.isSeeded).reduce((s, o) => s + o.total, 0);
    const liveRevenue = validOrders.filter((o) => !o.isSeeded).reduce((s, o) => s + o.total, 0);
    const averageOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    const prodStats = new Map<string, { name: string; category: string; quantity: number; revenue: number }>();
    const catStats = new Map<string, { categoryId: string; name: string; itemsSold: number; revenue: number }>();

    for (const o of validOrders) {
      for (const item of o.items) {
        const catName = catNameById.get(item.categoryId) || 'Other';
        const p = prodStats.get(item.menuItemId) || { name: item.name, category: catName, quantity: 0, revenue: 0 };
        p.quantity += item.quantity;
        p.revenue += item.lineTotal;
        prodStats.set(item.menuItemId, p);

        const c = catStats.get(item.categoryId) || { categoryId: item.categoryId, name: catName, itemsSold: 0, revenue: 0 };
        c.itemsSold += item.quantity;
        c.revenue += item.lineTotal;
        catStats.set(item.categoryId, c);
      }
    }

    const todayIst = getIstDateKey();
    const dailySales: Array<{ date: string; label: string; revenue: number; orders: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const key = shiftIstDateKey(todayIst, -i);
      const dayOrders = validOrders.filter((o) => getIstDateKey(o.createdAt) === key);
      dailySales.push({
        date: key,
        label: formatIstDayLabel(key, { day: 'numeric', month: 'short' }),
        revenue: dayOrders.reduce((s, o) => s + o.total, 0),
        orders: dayOrders.length,
      });
    }

    const monthMap = new Map<string, { month: string; revenue: number; orders: number }>();
    for (const o of validOrders) {
      const { key, label } = getIstMonthKey(o.createdAt);
      const m = monthMap.get(key) || { month: label, revenue: 0, orders: 0 };
      m.revenue += o.total;
      m.orders += 1;
      monthMap.set(key, m);
    }

    const reservationCounts: Record<ReservationStatus, number> = {
      Pending: 0,
      Confirmed: 0,
      Cancelled: 0,
      Completed: 0,
      'No-show': 0,
    };
    let totalGuestsBooked = 0;
    for (const r of reservations) {
      reservationCounts[r.status] = (reservationCounts[r.status] || 0) + 1;
      if (r.status !== 'Cancelled' && r.status !== 'No-show') {
        totalGuestsBooked += r.guests;
      }
    }

    return {
      summary: {
        totalRevenue,
        seededRevenue,
        liveRevenue,
        totalOrders: orders.length,
        validOrdersCount: validOrders.length,
        seededOrdersCount: orders.filter((o) => o.isSeeded).length,
        liveOrdersCount: orders.filter((o) => !o.isSeeded).length,
        averageOrderValue,
        totalReservations: reservations.length,
        totalGuestsBooked,
      },
      popularProducts: Array.from(prodStats.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 8),
      categoryPerformance: Array.from(catStats.values()).sort((a, b) => b.revenue - a.revenue),
      dailySales,
      monthlySales: Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([, v]) => v),
      reservationOverview: reservationCounts,
    };
  },

  async getAdminWebsite() {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const categories = sortCategories(db.categories);
    return deepClone({
      siteContent: db.siteContent,
      settings: db.settings,
      gallery: [...db.gallery].sort((a, b) => a.displayOrder - b.displayOrder),
      menuItems: sortMenuItems(db.menuItems, categories),
    });
  },

  async updateAdminWebsite(payload: {
    siteContent?: Partial<SiteContent>;
    contactPatch?: Partial<StoreSettings>;
  }): Promise<{ siteContent: SiteContent; settings: StoreSettings }> {
    const db = readDemoDb();
    requireDemoAdmin(db);

    if (payload.siteContent) {
      const merged: SiteContent = {
        ...db.siteContent,
        ...payload.siteContent,
      };
      if (Array.isArray(merged.featuredItemIds)) {
        merged.featuredItemIds = merged.featuredItemIds.slice(0, 6);
      }
      db.siteContent = merged;
    }

    if (payload.contactPatch) {
      db.settings = validateSettingsPatch(payload.contactPatch, db.settings);
    }

    writeDemoDb(db);
    return deepClone({ siteContent: db.siteContent, settings: db.settings });
  },

  async addGalleryImage(payload: Partial<GalleryImage>): Promise<{ image: GalleryImage }> {
    const db = readDemoDb();
    requireDemoAdmin(db);

    const cleanTitle = String(payload.title || '').trim();
    const cleanImage = String(payload.image || '').trim();
    if (cleanTitle.length < 2) throw new DemoHttpError('Image title is required.', 400);
    if (!isSafeImageUrl(cleanImage)) {
      throw new DemoHttpError('Image must be a local /images/... path or valid https:// URL.', 400);
    }

    const maxOrder = db.gallery.reduce((max, g) => Math.max(max, g.displayOrder), 0);
    const entry: GalleryImage = {
      id: `gal-${randomHex(4)}`,
      title: cleanTitle,
      caption: String(payload.caption || '').trim() || 'Brew & Butter — Satellite, Ahmedabad',
      category: ['Coffee', 'Pastries', 'Desserts', 'Interiors', 'Atmosphere'].includes(String(payload.category))
        ? (payload.category as GalleryImage['category'])
        : 'Atmosphere',
      image: cleanImage,
      aspect: ['tall', 'wide', 'square'].includes(String(payload.aspect))
        ? (payload.aspect as GalleryImage['aspect'])
        : 'square',
      displayOrder: maxOrder + 1,
    };

    db.gallery = [...db.gallery, entry];
    writeDemoDb(db);
    return { image: deepClone(entry) };
  },

  async deleteGalleryImage(id: string): Promise<{ ok: boolean }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    const before = db.gallery.length;
    db.gallery = db.gallery.filter((g) => g.id !== id);
    if (db.gallery.length === before) throw new DemoHttpError('Gallery item not found.', 404);
    writeDemoDb(db);
    return { ok: true };
  },

  async getAdminSettings(): Promise<{ settings: StoreSettings }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    return { settings: deepClone(db.settings) };
  },

  async updateAdminSettings(payload: Partial<StoreSettings>): Promise<{ settings: StoreSettings }> {
    const db = readDemoDb();
    requireDemoAdmin(db);
    db.settings = validateSettingsPatch(payload, db.settings);
    writeDemoDb(db);
    return { settings: deepClone(db.settings) };
  },
};
