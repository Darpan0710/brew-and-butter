import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  CapacityExceededError,
  ReferenceGenerationError,
  categoryExists,
  createAdminSession,
  createOrderWithUniqueNumber,
  createReservationAtomic,
  deleteAdminSession,
  deleteGalleryImage,
  deleteMenuItem,
  deleteOtherAdminSessions,
  findAdminByEmail,
  getAdminById,
  getAdminSession,
  getAllCategories,
  getAllGalleryImages,
  getAllMenuItems,
  getAllOrders,
  getAllReservations,
  getBookedGuestsForDate,
  getMenuItemById,
  getOrderById,
  getOrderByNumberAndToken,
  getSiteContent,
  getStoreSettings,
  initDatabase,
  insertGalleryImage,
  purgeExpiredAdminSessions,
  saveSiteContent,
  saveStoreSettings,
  updateAdminAccount,
  updateCategoryVisibility,
  updateOrder,
  updateReservationStatus,
  upsertMenuItem,
  verifyPassword,
} from './server/db.ts';
import {
  formatIstDayLabel,
  getIstDateKey,
  getIstMonthKey,
  shiftIstDateKey,
} from './src/lib/ist.ts';
import type {
  CustomizationGroup,
  CustomerSummary,
  FulfilmentType,
  GalleryImage,
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ReservationStatus,
  SelectedCustomization,
  SiteContent,
  StoreSettings,
} from './src/types/index.ts';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '2mb' }));

// ---------- Persistent SQLite Admin Sessions + CSRF + Rate Limiting ----------
const SESSION_COOKIE_NAME = 'bb_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SESSION_TTL_SECONDS = Math.floor(SESSION_TTL_MS / 1000);

interface AuthedRequest extends Request {
  adminId?: string;
  sessionToken?: string;
  csrfToken?: string;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return proto === 'https';
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (IS_PROD && isHttpsRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (IS_PROD && isHttpsRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function getClientIp(req: Request): string {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || req.ip || req.socket.remoteAddress || 'unknown';
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 10;
const loginFailures = new Map<string, { count: number; resetAt: number }>();

function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || entry.resetAt <= now) {
    if (entry) loginFailures.delete(ip);
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= LOGIN_MAX_FAILURES) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginFailures.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearLoginFailures(ip: string): void {
  loginFailures.delete(ip);
}

// Periodically purge expired sessions and rate-limit windows
setInterval(() => {
  try {
    purgeExpiredAdminSessions();
    const now = Date.now();
    for (const [ip, entry] of loginFailures.entries()) {
      if (entry.resetAt <= now) loginFailures.delete(ip);
    }
  } catch {
    // ignore cleanup error
  }
}, 15 * 60 * 1000).unref();

function timingSafeEqualsText(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  res.setHeader('Cache-Control', 'no-store');
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const session = getAdminSession(token);
  if (!session) {
    clearSessionCookie(req, res);
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    const suppliedCsrf = String(req.headers['x-csrf-token'] || '').trim();
    if (!suppliedCsrf || !timingSafeEqualsText(suppliedCsrf, session.csrfToken)) {
      return res.status(403).json({ error: 'Invalid or missing CSRF security token. Please refresh and try again.' });
    }
  }

  req.adminId = session.adminId;
  req.sessionToken = token;
  req.csrfToken = session.csrfToken;
  return next();
}

function noStore(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('Cache-Control', 'no-store');
  next();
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

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function validateCustomizations(raw: unknown): { ok: true; value: CustomizationGroup[] } | { ok: false; error: string } {
  if (!Array.isArray(raw)) {
    return { ok: false, error: 'Customisations must be an array.' };
  }
  const normalized: CustomizationGroup[] = [];
  for (const g of raw) {
    if (!g || typeof g !== 'object') {
      return { ok: false, error: 'Invalid customisation group entry.' };
    }
    const grp = g as Record<string, unknown>;
    const id = String(grp.id || '').trim();
    const name = String(grp.name || '').trim();
    const type = grp.type === 'single' ? 'single' : grp.type === 'multiple' ? 'multiple' : null;
    if (!id || !name || !type) {
      return { ok: false, error: 'Each customisation group requires an id, name, and valid type (single or multiple).' };
    }
    if (!Array.isArray(grp.options)) {
      return { ok: false, error: `Options for "${name}" must be an array.` };
    }
    const opts: CustomizationGroup['options'] = [];
    for (const o of grp.options) {
      if (!o || typeof o !== 'object') {
        return { ok: false, error: `Invalid option in "${name}".` };
      }
      const opt = o as Record<string, unknown>;
      const optId = String(opt.id || '').trim();
      const label = String(opt.label || '').trim();
      const priceDelta = Number(opt.priceDelta);
      if (!optId || !label || !Number.isFinite(priceDelta) || priceDelta < 0 || priceDelta > 5000) {
        return { ok: false, error: `Invalid option label or price in "${name}".` };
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
  return { ok: true, value: normalized };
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

function validateSettingsPatch(
  incomingRaw: unknown,
  current: StoreSettings
): { ok: true; value: StoreSettings } | { ok: false; error: string } {
  if (!incomingRaw || typeof incomingRaw !== 'object' || Array.isArray(incomingRaw)) {
    return { ok: false, error: 'Settings payload must be a JSON object.' };
  }
  const incoming = incomingRaw as Record<string, unknown>;
  const unexpected = Object.keys(incoming).filter((k) => !ALLOWED_SETTINGS_KEYS.has(k));
  if (unexpected.length > 0) {
    return { ok: false, error: `Unsupported settings field(s): ${unexpected.join(', ')}` };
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
      return { ok: false, error: 'Cafe name must be 2–80 characters.' };
    }
    next.cafeName = incoming.cafeName.trim();
  }
  if (incoming.tagline !== undefined) {
    if (typeof incoming.tagline !== 'string' || incoming.tagline.trim().length < 2 || incoming.tagline.trim().length > 140) {
      return { ok: false, error: 'Tagline must be 2–140 characters.' };
    }
    next.tagline = incoming.tagline.trim();
  }
  if (incoming.address !== undefined) {
    if (typeof incoming.address !== 'string' || incoming.address.trim().length < 5 || incoming.address.trim().length > 240) {
      return { ok: false, error: 'Address must be 5–240 characters.' };
    }
    next.address = incoming.address.trim();
  }
  if (incoming.phone !== undefined) {
    if (typeof incoming.phone !== 'string' || !/^[0-9+\-()\s]{6,20}$/.test(incoming.phone.trim())) {
      return { ok: false, error: 'Contact phone must be a valid 6–20 character phone number.' };
    }
    next.phone = incoming.phone.trim();
  }
  if (incoming.email !== undefined) {
    if (typeof incoming.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(incoming.email.trim())) {
      return { ok: false, error: 'Contact email must be a valid email address.' };
    }
    next.email = incoming.email.trim();
  }
  if (incoming.openingHours !== undefined) {
    if (!incoming.openingHours || typeof incoming.openingHours !== 'object' || Array.isArray(incoming.openingHours)) {
      return { ok: false, error: 'openingHours must be an object.' };
    }
    const oh = incoming.openingHours as Record<string, unknown>;
    const badOh = Object.keys(oh).filter((k) => k !== 'weekdays' && k !== 'weekends');
    if (badOh.length > 0) {
      return { ok: false, error: `Unsupported openingHours field(s): ${badOh.join(', ')}` };
    }
    if (oh.weekdays !== undefined) {
      if (typeof oh.weekdays !== 'string' || !oh.weekdays.trim()) {
        return { ok: false, error: 'Weekday opening hours must be a non-empty string.' };
      }
      next.openingHours.weekdays = oh.weekdays.trim().slice(0, 100);
    }
    if (oh.weekends !== undefined) {
      if (typeof oh.weekends !== 'string' || !oh.weekends.trim()) {
        return { ok: false, error: 'Weekend opening hours must be a non-empty string.' };
      }
      next.openingHours.weekends = oh.weekends.trim().slice(0, 100);
    }
  }
  if (incoming.prepTimeMinutes !== undefined) {
    const v = Number(incoming.prepTimeMinutes);
    if (typeof incoming.prepTimeMinutes !== 'number' || !Number.isInteger(v) || v < 5 || v > 180) {
      return { ok: false, error: 'Preparation time must be an integer between 5 and 180 minutes.' };
    }
    next.prepTimeMinutes = v;
  }
  if (incoming.taxRatePercent !== undefined) {
    const v = Number(incoming.taxRatePercent);
    if (typeof incoming.taxRatePercent !== 'number' || !Number.isFinite(v) || v < 0 || v > 28) {
      return { ok: false, error: 'GST tax rate must be a number between 0 and 28.' };
    }
    next.taxRatePercent = v;
  }
  if (incoming.pickupEnabled !== undefined) {
    if (typeof incoming.pickupEnabled !== 'boolean') {
      return { ok: false, error: 'pickupEnabled must be a boolean.' };
    }
    next.pickupEnabled = incoming.pickupEnabled;
  }
  if (incoming.deliveryEnabled !== undefined) {
    if (typeof incoming.deliveryEnabled !== 'boolean') {
      return { ok: false, error: 'deliveryEnabled must be a boolean.' };
    }
    next.deliveryEnabled = incoming.deliveryEnabled;
  }
  if (incoming.deliveryFeeDefault !== undefined) {
    const v = Number(incoming.deliveryFeeDefault);
    if (typeof incoming.deliveryFeeDefault !== 'number' || !Number.isFinite(v) || v < 0 || v > 5000) {
      return { ok: false, error: 'Default delivery fee must be between 0 and 5000.' };
    }
    next.deliveryFeeDefault = Math.round(v);
  }
  if (incoming.pickupSlots !== undefined) {
    if (!Array.isArray(incoming.pickupSlots) || incoming.pickupSlots.some((s) => typeof s !== 'string' || !s.trim())) {
      return { ok: false, error: 'pickupSlots must be an array of non-empty time strings.' };
    }
    next.pickupSlots = Array.from(new Set(incoming.pickupSlots.map((s) => s.trim())));
  }
  if (incoming.reservationSlots !== undefined) {
    if (
      !Array.isArray(incoming.reservationSlots) ||
      incoming.reservationSlots.some((s) => typeof s !== 'string' || !s.trim())
    ) {
      return { ok: false, error: 'reservationSlots must be an array of non-empty time strings.' };
    }
    next.reservationSlots = Array.from(new Set(incoming.reservationSlots.map((s) => s.trim())));
  }
  if (incoming.deliveryAreas !== undefined) {
    if (!Array.isArray(incoming.deliveryAreas)) {
      return { ok: false, error: 'deliveryAreas must be an array.' };
    }
    const areas: StoreSettings['deliveryAreas'] = [];
    for (const a of incoming.deliveryAreas) {
      if (!a || typeof a !== 'object' || Array.isArray(a)) {
        return { ok: false, error: 'Invalid delivery area entry.' };
      }
      const area = a as Record<string, unknown>;
      if (typeof area.name !== 'string' || !area.name.trim()) {
        return { ok: false, error: 'Delivery area name must be non-empty.' };
      }
      if (typeof area.fee !== 'number' || !Number.isFinite(area.fee) || area.fee < 0 || area.fee > 5000) {
        return { ok: false, error: `Delivery fee for ${area.name} must be between 0 and 5000.` };
      }
      areas.push({ name: area.name.trim(), fee: Math.round(area.fee) });
    }
    next.deliveryAreas = areas;
  }
  if (incoming.paymentMethods !== undefined) {
    if (!incoming.paymentMethods || typeof incoming.paymentMethods !== 'object' || Array.isArray(incoming.paymentMethods)) {
      return { ok: false, error: 'paymentMethods must be an object.' };
    }
    const pm = incoming.paymentMethods as Record<string, unknown>;
    const allowedPm = new Set(['onlineDemo', 'cashPickup', 'upiCafe', 'cashDelivery']);
    const badPm = Object.keys(pm).filter((k) => !allowedPm.has(k));
    if (badPm.length > 0) {
      return { ok: false, error: `Unsupported paymentMethods field(s): ${badPm.join(', ')}` };
    }
    for (const k of allowedPm) {
      if (pm[k] !== undefined) {
        if (typeof pm[k] !== 'boolean') {
          return { ok: false, error: `paymentMethods.${k} must be a boolean.` };
        }
        next.paymentMethods[k as keyof StoreSettings['paymentMethods']] = pm[k] as boolean;
      }
    }
  }
  if (incoming.maxGuestsPerSlot !== undefined) {
    const v = Number(incoming.maxGuestsPerSlot);
    if (typeof incoming.maxGuestsPerSlot !== 'number' || !Number.isInteger(v) || v < 1 || v > 200) {
      return { ok: false, error: 'maxGuestsPerSlot must be an integer between 1 and 200.' };
    }
    next.maxGuestsPerSlot = v;
  }
  if (incoming.maxPartySize !== undefined) {
    const v = Number(incoming.maxPartySize);
    if (typeof incoming.maxPartySize !== 'number' || !Number.isInteger(v) || v < 1 || v > 50) {
      return { ok: false, error: 'maxPartySize must be an integer between 1 and 50.' };
    }
    next.maxPartySize = v;
  }
  if (next.maxPartySize > next.maxGuestsPerSlot) {
    return { ok: false, error: 'maxPartySize cannot exceed maxGuestsPerSlot.' };
  }
  if (incoming.blockedDates !== undefined) {
    if (
      !Array.isArray(incoming.blockedDates) ||
      incoming.blockedDates.some((d) => typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.trim()))
    ) {
      return { ok: false, error: 'blockedDates must be an array of YYYY-MM-DD strings.' };
    }
    next.blockedDates = Array.from(new Set(incoming.blockedDates.map((d) => d.trim()))).sort();
  }

  return { ok: true, value: next };
}

const ALLOWED_SITE_CONTENT_KEYS = new Set([
  'heroHeadline',
  'heroSubheadline',
  'heroDescription',
  'promoBannerEnabled',
  'promoBannerText',
  'featuredItemIds',
  'signatureItemIds',
  'seasonalSpecials',
  'testimonials',
  'footerTagline',
  'footerNote',
]);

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

// =========================================================
// PUBLIC STOREFRONT API ROUTES
// =========================================================

app.get('/api/bootstrap', (_req, res) => {
  res.json({
    categories: getAllCategories(true),
    menuItems: getAllMenuItems(true),
    siteContent: getSiteContent(),
    settings: getStoreSettings(),
    gallery: getAllGalleryImages(),
  });
});

app.get('/api/menu', (_req, res) => {
  res.json({
    categories: getAllCategories(true),
    menuItems: getAllMenuItems(true),
  });
});

app.get('/api/site', (_req, res) => {
  res.json({
    siteContent: getSiteContent(),
    settings: getStoreSettings(),
    gallery: getAllGalleryImages(),
  });
});

app.get('/api/reservations/availability', noStore, (req, res) => {
  const date = String(req.query.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Valid YYYY-MM-DD date is required.' });
  }
  const settings = getStoreSettings();
  const today = getIstDateKey();
  const isPast = date < today;
  const isBlocked = settings.blockedDates.includes(date);
  const bookedMap = getBookedGuestsForDate(date);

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

  return res.json({
    date,
    isPast,
    isBlocked,
    maxGuestsPerSlot: settings.maxGuestsPerSlot,
    maxPartySize: settings.maxPartySize,
    slots,
  });
});

app.post('/api/reservations', noStore, (req, res, next) => {
  try {
    const { customerName, customerPhone, date, timeSlot, guests, specialRequests } = req.body || {};
    const name = String(customerName || '').trim();
    const phone = String(customerPhone || '').replace(/\s+/g, '').trim();
    const dateStr = String(date || '').trim();
    const slot = String(timeSlot || '').trim();
    const guestCount = Number(guests);

    if (name.length < 2) return res.status(400).json({ error: 'Please enter your full name.' });
    if (!/^[0-9+\-()]{8,15}$/.test(phone)) {
      return res.status(400).json({ error: 'Please enter a valid contact phone number (8–15 digits).' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return res.status(400).json({ error: 'Please choose a valid reservation date.' });
    }

    const settings = getStoreSettings();
    const today = getIstDateKey();
    if (dateStr < today) {
      return res.status(400).json({ error: 'Past dates cannot be reserved.' });
    }
    if (settings.blockedDates.includes(dateStr)) {
      return res.status(400).json({ error: 'Brew & Butter is unavailable for online bookings on that date.' });
    }
    if (!settings.reservationSlots.includes(slot)) {
      return res.status(400).json({ error: 'Selected time slot is not available.' });
    }
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > settings.maxPartySize) {
      return res.status(400).json({ error: `Party size must be between 1 and ${settings.maxPartySize} guests.` });
    }

    const reservation = createReservationAtomic({
      customerName: name,
      customerPhone: phone,
      date: dateStr,
      timeSlot: slot,
      guests: guestCount,
      specialRequests: String(specialRequests || '').trim().slice(0, 400) || undefined,
      maxGuestsPerSlot: settings.maxGuestsPerSlot,
    });

    return res.status(201).json({ reservation });
  } catch (err) {
    if (err instanceof CapacityExceededError) {
      return res.status(409).json({ error: err.message });
    }
    if (err instanceof ReferenceGenerationError) {
      return res.status(503).json({ error: err.message });
    }
    return next(err);
  }
});

app.post('/api/orders', noStore, (req, res, next) => {
  const {
    customerName,
    customerPhone,
    customerEmail,
    fulfilmentType,
    pickupTimeSlot,
    deliveryAddress,
    deliveryArea,
    paymentMethod,
    simulationOutcome,
    items,
    notes,
  } = req.body || {};

  const settings = getStoreSettings();
  const name = String(customerName || '').trim();
  const phone = String(customerPhone || '').replace(/\s+/g, '').trim();
  const email = String(customerEmail || '').trim();
  const fulfilment: FulfilmentType = fulfilmentType === 'delivery' ? 'delivery' : 'pickup';
  const method = String(paymentMethod || '') as PaymentMethod;

  if (name.length < 2) return res.status(400).json({ error: 'Please enter your full name.' });
  if (!/^[0-9+\-()]{8,15}$/.test(phone)) {
    return res.status(400).json({ error: 'Please enter a valid phone number.' });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  // Fulfilment validation
  let deliveryFee = 0;
  let validatedPickupSlot: string | undefined;
  let validatedDeliveryArea: string | undefined;
  let validatedDeliveryAddress: string | undefined;

  if (fulfilment === 'delivery') {
    if (!settings.deliveryEnabled) {
      return res.status(400).json({ error: 'Delivery is currently disabled. Please choose café pickup.' });
    }
    const addr = String(deliveryAddress || '').trim();
    if (addr.length < 8) {
      return res.status(400).json({ error: 'Please provide a complete delivery address.' });
    }
    const areaObj = settings.deliveryAreas.find((a) => a.name === deliveryArea);
    if (!areaObj) {
      return res.status(400).json({ error: 'Please select a supported Ahmedabad delivery area.' });
    }
    validatedDeliveryAddress = addr;
    validatedDeliveryArea = areaObj.name;
    deliveryFee = areaObj.fee;
  } else {
    if (!settings.pickupEnabled) {
      return res.status(400).json({ error: 'Pickup ordering is currently unavailable.' });
    }
    const slot = String(pickupTimeSlot || '').trim();
    if (!slot || (slot !== 'ASAP' && !settings.pickupSlots.includes(slot))) {
      return res.status(400).json({ error: 'Please select an available pickup time slot.' });
    }
    validatedPickupSlot = slot === 'ASAP' ? `ASAP (~${settings.prepTimeMinutes} mins)` : slot;
  }

  // Payment method validation
  if (method === 'online_demo' && !settings.paymentMethods.onlineDemo) {
    return res.status(400).json({ error: 'Online demo payment is currently disabled.' });
  }
  if (method === 'cash_pickup' && (!settings.paymentMethods.cashPickup || fulfilment !== 'pickup')) {
    return res.status(400).json({ error: 'Cash at pickup is not available for this fulfilment mode.' });
  }
  if (method === 'upi_cafe' && (!settings.paymentMethods.upiCafe || fulfilment !== 'pickup')) {
    return res.status(400).json({ error: 'UPI at café is only available for pickup orders.' });
  }
  if (method === 'cash_delivery' && (!settings.paymentMethods.cashDelivery || fulfilment !== 'delivery')) {
    return res.status(400).json({ error: 'Cash on delivery is only available when delivery is selected.' });
  }
  if (!['online_demo', 'cash_pickup', 'upi_cafe', 'cash_delivery'].includes(method)) {
    return res.status(400).json({ error: 'Please select a valid payment method.' });
  }

  // Online payment demo simulation rules:
  // Only 'success' creates a confirmed paid order; failed or cancelled never become paid orders.
  if (method === 'online_demo') {
    if (simulationOutcome === 'failed') {
      return res.status(402).json({
        error: 'Simulated demo payment failed. No order was confirmed or charged. You may retry or switch payment methods.',
        simulationOutcome: 'failed',
      });
    }
    if (simulationOutcome === 'cancelled') {
      return res.status(400).json({
        error: 'Simulated demo payment was cancelled before completion. Your cart remains intact.',
        simulationOutcome: 'cancelled',
      });
    }
    if (simulationOutcome !== 'success') {
      return res.status(400).json({ error: 'Please complete the simulated online payment step.' });
    }
  }

  // Authoritative server-side pricing calculation from menu DB
  const verifiedItems: OrderItem[] = [];
  let subtotal = 0;

  for (const rawItem of items) {
    const dbItem = getMenuItemById(String(rawItem.menuItemId || ''));
    if (!dbItem) {
      return res.status(400).json({ error: 'One or more items in your cart are no longer on the menu.' });
    }
    if (!dbItem.available) {
      return res.status(400).json({ error: `${dbItem.name} is currently sold out. Please remove it from your cart.` });
    }
    const qty = Number(rawItem.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 25) {
      return res.status(400).json({ error: `Invalid quantity for ${dbItem.name}.` });
    }

    const selectedCustomizations: SelectedCustomization[] = [];
    let addonTotal = 0;
    const rawSelected = Array.isArray(rawItem.selectedCustomizations) ? rawItem.selectedCustomizations : [];

    for (const sel of rawSelected) {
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

  try {
    const order = createOrderWithUniqueNumber((orderNumber) => {
      const now = new Date().toISOString();
      const lookupToken = crypto.randomBytes(10).toString('hex');

      const paymentStatus: PaymentStatus = method === 'online_demo' ? 'Paid (Demo)' : 'Unpaid';
      const initialNote =
        method === 'online_demo'
          ? 'Simulated demo online payment succeeded'
          : method === 'upi_cafe'
            ? 'UPI payment pending at café counter'
            : method === 'cash_delivery'
              ? 'Cash on delivery — unpaid until collected'
              : 'Cash at pickup — unpaid until collected';

      return {
        id: `ord-${crypto.randomUUID()}`,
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
        notes: String(notes || '').trim().slice(0, 300) || undefined,
        isSeeded: false,
        createdAt: now,
        updatedAt: now,
        statusHistory: [{ status: 'New order', timestamp: now, note: initialNote }],
      };
    });

    return res.status(201).json({ order });
  } catch (err) {
    if (err instanceof ReferenceGenerationError) {
      return res.status(503).json({ error: err.message });
    }
    return next(err);
  }
});

// Secure Order Tracking: requires BOTH orderNumber AND cryptographic lookupToken
app.get('/api/orders/track', noStore, (req, res) => {
  const orderNumber = String(req.query.orderNumber || '').trim();
  const token = String(req.query.token || '').trim();

  if (!orderNumber || !token) {
    return res.status(400).json({ error: 'Both Order Number and Secure Lookup Token are required.' });
  }

  const order = getOrderByNumberAndToken(orderNumber, token);
  if (!order) {
    return res.status(404).json({
      error: 'No matching order found. Please check both your Order Number and Secure Lookup Token.',
    });
  }

  // Return customer-safe tracking view (never expose other orders)
  return res.json({ order });
});

// =========================================================
// ADMIN AUTHENTICATION ROUTES
// =========================================================

app.post('/api/admin/login', noStore, (req, res) => {
  const ip = getClientIp(req);
  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    return res.status(429).json({
      error: `Too many failed sign-in attempts. Please wait ${limit.retryAfterSec} seconds before trying again.`,
    });
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '').trim();

  if (!email || !password || email.length > 160 || password.length > 200) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const admin = findAdminByEmail(email);
  if (!admin || !verifyPassword(password, admin.passwordHash, admin.passwordSalt)) {
    recordLoginFailure(ip);
    return res.status(401).json({ error: 'Invalid admin email or password.' });
  }

  clearLoginFailures(ip);
  const { sessionToken, csrfToken } = createAdminSession(admin.id, SESSION_TTL_MS);
  setSessionCookie(req, res, sessionToken);

  return res.json({
    csrfToken,
    admin: { id: admin.id, email: admin.email, name: admin.name },
  });
});

app.post('/api/admin/logout', requireAdmin, (req: AuthedRequest, res) => {
  if (req.sessionToken) {
    deleteAdminSession(req.sessionToken);
  }
  clearSessionCookie(req, res);
  return res.json({ ok: true });
});

app.get('/api/admin/me', requireAdmin, (req: AuthedRequest, res) => {
  const admin = getAdminById(req.adminId!);
  if (!admin) {
    if (req.sessionToken) deleteAdminSession(req.sessionToken);
    clearSessionCookie(req, res);
    return res.status(401).json({ error: 'Admin account not found.' });
  }
  return res.json({ admin, csrfToken: req.csrfToken });
});

app.put('/api/admin/account', requireAdmin, (req: AuthedRequest, res) => {
  const { name, currentPassword, newPassword } = req.body || {};
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    return res.status(400).json({ error: 'Display name must be between 2 and 80 characters.' });
  }

  const adminId = req.adminId!;
  const existing = getAdminById(adminId);
  if (!existing) return res.status(404).json({ error: 'Admin not found.' });

  if (newPassword) {
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 200) {
      return res.status(400).json({ error: 'New password must be between 8 and 200 characters.' });
    }
    const full = findAdminByEmail(existing.email);
    if (!full || !verifyPassword(String(currentPassword || ''), full.passwordHash, full.passwordSalt)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    const updated = updateAdminAccount(adminId, cleanName, newPassword);
    deleteOtherAdminSessions(adminId, req.sessionToken);
    return res.json({ admin: updated });
  }

  const updated = updateAdminAccount(adminId, cleanName);
  return res.json({ admin: updated });
});

// =========================================================
// PROTECTED ADMIN MODULE API ROUTES
// =========================================================

// 1. DASHBOARD
app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const orders = getAllOrders();
  const reservations = getAllReservations();
  const today = getIstDateKey();

  const todaysOrders = orders.filter((o) => getIstDateKey(o.createdAt) === today);
  const todaysReservations = reservations.filter((r) => r.date === today);
  const pendingOrders = orders.filter((o) => ['Pending payment', 'New order', 'Accepted', 'Preparing'].includes(o.status));

  const activeOrders = orders.filter((o) => !['Cancelled', 'Rejected', 'Refunded'].includes(o.status));
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const liveRevenue = activeOrders.filter((o) => !o.isSeeded).reduce((sum, o) => sum + o.total, 0);
  const seededRevenue = activeOrders.filter((o) => o.isSeeded).reduce((sum, o) => sum + o.total, 0);

  // Popular products from real stored orders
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

  // 7-day sales overview in Asia/Kolkata (IST)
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

  return res.json({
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
    recentOrders: orders.slice(0, 6),
    upcomingReservations: reservations
      .filter((r) => r.date >= today && ['Pending', 'Confirmed'].includes(r.status))
      .slice(0, 6),
    dailySales,
  });
});

// 2. ORDERS
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  res.json({ orders: getAllOrders() });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const order = getOrderById(String(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const nextStatus = String(req.body?.status || '') as OrderStatus;
  const note = String(req.body?.note || '').trim();

  if (!VALID_ORDER_STATUSES.includes(nextStatus)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  if (nextStatus === 'Out for delivery' && order.fulfilmentType !== 'delivery') {
    return res.status(400).json({ error: 'Pickup orders cannot be marked Out for delivery.' });
  }
  if (nextStatus === 'Ready for pickup' && order.fulfilmentType !== 'pickup') {
    return res.status(400).json({ error: 'Delivery orders use Out for delivery rather than Ready for pickup.' });
  }
  if (nextStatus === 'Refunded' && order.paymentStatus !== 'Paid (Demo)') {
    return res.status(400).json({ error: 'Only paid orders can be marked as Refunded.' });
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
      note: note || (nextStatus === 'Refunded' ? 'Simulated demo refund initiated by staff' : undefined),
    },
  ];
  updateOrder(order);
  return res.json({ order });
});

app.patch('/api/admin/orders/:id/payment', requireAdmin, (req, res) => {
  const order = getOrderById(String(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const action = String(req.body?.action || '');
  const now = new Date().toISOString();

  if (action === 'mark_paid') {
    order.paymentStatus = 'Paid (Demo)';
    order.updatedAt = now;
    order.statusHistory = [
      ...order.statusHistory,
      { status: order.status, timestamp: now, note: 'Cash / counter payment marked received by staff' },
    ];
    updateOrder(order);
    return res.json({ order });
  }

  if (action === 'refund_demo') {
    if (order.paymentStatus !== 'Paid (Demo)') {
      return res.status(400).json({ error: 'Only paid orders can be refunded.' });
    }
    order.paymentStatus = 'Refunded (Demo)';
    order.status = 'Refunded';
    order.updatedAt = now;
    order.statusHistory = [
      ...order.statusHistory,
      { status: 'Refunded', timestamp: now, note: 'Simulated demo refund processed by admin' },
    ];
    updateOrder(order);
    return res.json({ order });
  }

  return res.status(400).json({ error: 'Unknown payment action.' });
});

// 3. RESERVATIONS
app.get('/api/admin/reservations', requireAdmin, (_req, res) => {
  res.json({
    reservations: getAllReservations(),
    settings: getStoreSettings(),
  });
});

app.patch('/api/admin/reservations/:id/status', requireAdmin, (req, res) => {
  const status = String(req.body?.status || '') as ReservationStatus;
  if (!VALID_RESERVATION_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid reservation status.' });
  }
  const updated = updateReservationStatus(String(req.params.id), status);
  if (!updated) return res.status(404).json({ error: 'Reservation not found.' });
  return res.json({ reservation: updated });
});

// 4. MENU MANAGEMENT
app.get('/api/admin/menu', requireAdmin, (_req, res) => {
  res.json({
    categories: getAllCategories(false),
    menuItems: getAllMenuItems(false),
  });
});

app.post('/api/admin/menu/items', requireAdmin, (req, res) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const categoryId = String(body.categoryId || '').trim();
  const price = Number(body.price);
  const description = String(body.description || '').trim();
  const image = String(body.image || '/images/menu/cappuccino.webp').trim();

  if (name.length < 2) return res.status(400).json({ error: 'Product name is required.' });
  if (!categoryId || !categoryExists(categoryId)) {
    return res.status(400).json({ error: 'Selected menu category does not exist.' });
  }
  if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ error: 'Valid positive price is required.' });
  if (!isSafeImageUrl(image)) {
    return res.status(400).json({ error: 'Image must be a local /images/... path or valid https:// URL.' });
  }

  let customizations: CustomizationGroup[] = [];
  if (body.customizations !== undefined) {
    const check = validateCustomizations(body.customizations);
    if (!check.ok) return res.status(400).json({ error: check.error });
    customizations = check.value;
  }

  const slugBase = slugify(name) || 'item';
  const item: MenuItem = {
    id: `item-${slugBase}-${crypto.randomBytes(3).toString('hex')}`,
    categoryId,
    name,
    slug: slugBase,
    price: Math.round(price),
    description: description || '100% vegetarian & eggless house specialty.',
    image,
    available: body.available !== false,
    featured: Boolean(body.featured),
    signature: Boolean(body.signature),
    isVegetarian: true,
    isEggless: true,
    dietaryNote: String(body.dietaryNote || '100% Vegetarian · Eggless').trim(),
    customizations,
  };

  upsertMenuItem(item);
  return res.status(201).json({ item });
});

app.put('/api/admin/menu/items/:id', requireAdmin, (req, res) => {
  const existing = getMenuItemById(String(req.params.id));
  if (!existing) return res.status(404).json({ error: 'Product not found.' });

  const body = req.body || {};
  const name = body.name !== undefined ? String(body.name).trim() : existing.name;
  const categoryId = body.categoryId !== undefined ? String(body.categoryId).trim() : existing.categoryId;
  const price = body.price !== undefined ? Number(body.price) : existing.price;
  const image = body.image !== undefined ? String(body.image).trim() : existing.image;

  if (name.length < 2) return res.status(400).json({ error: 'Product name is required.' });
  if (!categoryId || !categoryExists(categoryId)) {
    return res.status(400).json({ error: 'Selected menu category does not exist.' });
  }
  if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ error: 'Valid positive price is required.' });
  if (!isSafeImageUrl(image)) {
    return res.status(400).json({ error: 'Image must be a local /images/... path or valid https:// URL.' });
  }

  let customizations = existing.customizations;
  if (body.customizations !== undefined) {
    const check = validateCustomizations(body.customizations);
    if (!check.ok) return res.status(400).json({ error: check.error });
    customizations = check.value;
  }

  const updated: MenuItem = {
    ...existing,
    categoryId,
    name,
    slug: slugify(name) || existing.slug,
    price: Math.round(price),
    description: body.description !== undefined ? String(body.description).trim() : existing.description,
    image,
    available: body.available !== undefined ? Boolean(body.available) : existing.available,
    featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
    signature: body.signature !== undefined ? Boolean(body.signature) : existing.signature,
    dietaryNote: body.dietaryNote !== undefined ? String(body.dietaryNote).trim() : existing.dietaryNote,
    customizations,
  };

  upsertMenuItem(updated);
  return res.json({ item: updated });
});

app.delete('/api/admin/menu/items/:id', requireAdmin, (req, res) => {
  const deleted = deleteMenuItem(String(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Product not found.' });
  return res.json({ ok: true });
});

app.patch('/api/admin/menu/categories/:id', requireAdmin, (req, res) => {
  const visible = Boolean(req.body?.visible);
  const ok = updateCategoryVisibility(String(req.params.id), visible);
  if (!ok) return res.status(404).json({ error: 'Category not found.' });
  return res.json({ ok: true, visible });
});

// 5. CUSTOMERS (Derived dynamically from stored demo orders + reservations)
app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const orders = getAllOrders();
  const reservations = getAllReservations();
  const map = new Map<string, CustomerSummary>();

  for (const o of orders) {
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

  for (const r of reservations) {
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
  return res.json({ customers });
});

// 6. REPORTS (Real calculations strictly from stored SQLite records)
app.get('/api/admin/reports', requireAdmin, (_req, res) => {
  const orders = getAllOrders();
  const reservations = getAllReservations();
  const categories = getAllCategories(false);
  const catNameById = new Map(categories.map((c) => [c.id, c.name]));

  const validOrders = orders.filter((o) => !['Cancelled', 'Rejected', 'Refunded'].includes(o.status));
  const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
  const seededRevenue = validOrders.filter((o) => o.isSeeded).reduce((s, o) => s + o.total, 0);
  const liveRevenue = validOrders.filter((o) => !o.isSeeded).reduce((s, o) => s + o.total, 0);
  const averageOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

  // Popular products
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

  // Daily sales (last 14 days in Asia/Kolkata IST)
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

  // Monthly sales aggregation in Asia/Kolkata IST
  const monthMap = new Map<string, { month: string; revenue: number; orders: number }>();
  for (const o of validOrders) {
    const { key, label } = getIstMonthKey(o.createdAt);
    const m = monthMap.get(key) || { month: label, revenue: 0, orders: 0 };
    m.revenue += o.total;
    m.orders += 1;
    monthMap.set(key, m);
  }

  // Reservation overview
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

  return res.json({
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
  });
});

// 7. WEBSITE EDITOR & GALLERY
app.get('/api/admin/website', requireAdmin, (_req, res) => {
  res.json({
    siteContent: getSiteContent(),
    settings: getStoreSettings(),
    gallery: getAllGalleryImages(),
    menuItems: getAllMenuItems(false),
  });
});

app.put('/api/admin/website', requireAdmin, (req, res) => {
  const { siteContent, contactPatch } = req.body || {};
  if (siteContent !== undefined) {
    if (!siteContent || typeof siteContent !== 'object' || Array.isArray(siteContent)) {
      return res.status(400).json({ error: 'siteContent must be a JSON object.' });
    }
    const rawSite = siteContent as Record<string, unknown>;
    const badSiteKeys = Object.keys(rawSite).filter((k) => !ALLOWED_SITE_CONTENT_KEYS.has(k));
    if (badSiteKeys.length > 0) {
      return res.status(400).json({ error: `Unsupported siteContent field(s): ${badSiteKeys.join(', ')}` });
    }
    const current = getSiteContent();
    const merged: SiteContent = { ...current };
    for (const key of ['heroHeadline', 'heroSubheadline', 'heroDescription', 'promoBannerText', 'footerTagline', 'footerNote'] as const) {
      if (rawSite[key] !== undefined) {
        if (typeof rawSite[key] !== 'string') {
          return res.status(400).json({ error: `${key} must be a string.` });
        }
        merged[key] = rawSite[key].trim();
      }
    }
    if (rawSite.promoBannerEnabled !== undefined) {
      if (typeof rawSite.promoBannerEnabled !== 'boolean') {
        return res.status(400).json({ error: 'promoBannerEnabled must be a boolean.' });
      }
      merged.promoBannerEnabled = rawSite.promoBannerEnabled;
    }
    if (rawSite.featuredItemIds !== undefined) {
      if (!Array.isArray(rawSite.featuredItemIds) || rawSite.featuredItemIds.some((id) => typeof id !== 'string')) {
        return res.status(400).json({ error: 'featuredItemIds must be an array of item IDs.' });
      }
      merged.featuredItemIds = rawSite.featuredItemIds.slice(0, 6);
    }
    if (rawSite.signatureItemIds !== undefined) {
      if (!Array.isArray(rawSite.signatureItemIds) || rawSite.signatureItemIds.some((id) => typeof id !== 'string')) {
        return res.status(400).json({ error: 'signatureItemIds must be an array of item IDs.' });
      }
      merged.signatureItemIds = rawSite.signatureItemIds.slice(0, 8);
    }
    if (rawSite.seasonalSpecials !== undefined) {
      if (!Array.isArray(rawSite.seasonalSpecials)) {
        return res.status(400).json({ error: 'seasonalSpecials must be an array.' });
      }
      merged.seasonalSpecials = rawSite.seasonalSpecials;
    }
    if (rawSite.testimonials !== undefined) {
      if (!Array.isArray(rawSite.testimonials)) {
        return res.status(400).json({ error: 'testimonials must be an array.' });
      }
      merged.testimonials = rawSite.testimonials;
    }
    saveSiteContent(merged);
  }
  if (contactPatch !== undefined) {
    const curSettings = getStoreSettings();
    const check = validateSettingsPatch(contactPatch, curSettings);
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }
    saveStoreSettings(check.value);
  }
  return res.json({
    siteContent: getSiteContent(),
    settings: getStoreSettings(),
  });
});

app.post('/api/admin/gallery', requireAdmin, (req, res) => {
  const { title, caption, category, image, aspect } = req.body || {};
  const cleanTitle = String(title || '').trim();
  const cleanImage = String(image || '').trim();
  if (cleanTitle.length < 2) return res.status(400).json({ error: 'Image title is required.' });
  if (!isSafeImageUrl(cleanImage)) {
    return res.status(400).json({ error: 'Image must be a local /images/... path or valid https:// URL.' });
  }

  const entry = insertGalleryImage({
    id: `gal-${crypto.randomUUID().slice(0, 8)}`,
    title: cleanTitle,
    caption: String(caption || '').trim() || 'Brew & Butter — Satellite, Ahmedabad',
    category: ['Coffee', 'Pastries', 'Desserts', 'Interiors', 'Atmosphere'].includes(category)
      ? category
      : 'Atmosphere',
    image: cleanImage,
    aspect: ['tall', 'wide', 'square'].includes(aspect) ? aspect : 'square',
  });
  return res.status(201).json({ image: entry });
});

app.delete('/api/admin/gallery/:id', requireAdmin, (req, res) => {
  const ok = deleteGalleryImage(String(req.params.id));
  if (!ok) return res.status(404).json({ error: 'Gallery item not found.' });
  return res.json({ ok: true });
});

// 8. SETTINGS
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json({ settings: getStoreSettings() });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const current = getStoreSettings();
  const check = validateSettingsPatch(req.body, current);
  if (!check.ok) {
    return res.status(400).json({ error: check.error });
  }
  saveStoreSettings(check.value);
  return res.json({ settings: check.value });
});

// Unknown API routes return clean JSON 404 instead of falling through to SPA HTML
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// =========================================================
// FRONTEND SERVING (Vite dev middleware OR production dist)
// =========================================================

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // HMR is disabled in this environment; intercept /@vite/client so Vite 8
    // never attempts to open a WebSocket to port 24678 while keeping CSS
    // style injection (updateStyle / removeStyle) and import.meta.hot working.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
let lastInsertedStyle;

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}

export function injectQuery(url) {
  return url;
}

export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Centralized error handler (never leaks stack traces, SQLite internals, or filesystem paths)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (!IS_PROD) {
      console.error('[server error]', err);
    }
    return res.status(500).json({ error: 'An unexpected server error occurred. Please try again.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Brew & Butter server listening on http://0.0.0.0:${PORT} (${IS_PROD ? 'prod' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Brew & Butter server:', err);
  process.exit(1);
});
