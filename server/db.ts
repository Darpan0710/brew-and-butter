import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AdminUser,
  GalleryImage,
  MenuCategory,
  MenuItem,
  Order,
  Reservation,
  SiteContent,
  StoreSettings,
} from '../src/types/index.ts';
import {
  buildSeedOrders,
  buildSeedReservations,
  INITIAL_CATEGORIES,
  INITIAL_GALLERY,
  INITIAL_MENU_ITEMS,
  INITIAL_SETTINGS,
  INITIAL_SITE_CONTENT,
} from './seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'brew_and_butter.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

export class CapacityExceededError extends Error {
  readonly status = 409;
  readonly remainingSeats: number;
  constructor(remainingSeats: number, slot: string) {
    super(
      remainingSeats === 0
        ? 'This time slot is fully booked. Please choose another slot.'
        : `Only ${remainingSeats} guest seat(s) remain for ${slot}. Please adjust guests or choose another slot.`
    );
    this.remainingSeats = remainingSeats;
  }
}

export class ReferenceGenerationError extends Error {
  readonly status = 503;
  constructor(message = 'Unable to allocate a unique reference right now. Please try again.') {
    super(message);
  }
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0,
      visible INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      price REAL NOT NULL,
      description TEXT NOT NULL,
      image TEXT NOT NULL,
      available INTEGER NOT NULL DEFAULT 1,
      featured INTEGER NOT NULL DEFAULT 0,
      signature INTEGER NOT NULL DEFAULT 0,
      dietary_note TEXT NOT NULL,
      customizations_json TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      lookup_token TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT,
      fulfilment_type TEXT NOT NULL,
      pickup_time_slot TEXT,
      delivery_address TEXT,
      delivery_area TEXT,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      status TEXT NOT NULL,
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      tax_amount REAL NOT NULL,
      delivery_fee REAL NOT NULL,
      total REAL NOT NULL,
      estimated_prep_minutes INTEGER NOT NULL,
      notes TEXT,
      is_seeded INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      status_history_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      booking_ref TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      guests INTEGER NOT NULL,
      special_requests TEXT,
      status TEXT NOT NULL,
      is_seeded INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gallery_images (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      caption TEXT NOT NULL,
      category TEXT NOT NULL,
      image TEXT NOT NULL,
      aspect TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS kv_store (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      admin_id TEXT NOT NULL,
      csrf_token TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);
  `);

  // Seed categories if empty
  const catCount = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
  if (catCount === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (id, name, slug, description, display_order, visible) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const c of INITIAL_CATEGORIES) {
      insertCat.run(c.id, c.name, c.slug, c.description, c.displayOrder, c.visible ? 1 : 0);
    }
  }

  // Seed menu items if empty
  const itemCount = (db.prepare('SELECT COUNT(*) as c FROM menu_items').get() as { c: number }).c;
  if (itemCount === 0) {
    const insertItem = db.prepare(`
      INSERT INTO menu_items (
        id, category_id, name, slug, price, description, image,
        available, featured, signature, dietary_note, customizations_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of INITIAL_MENU_ITEMS) {
      insertItem.run(
        item.id,
        item.categoryId,
        item.name,
        item.slug,
        item.price,
        item.description,
        item.image,
        item.available ? 1 : 0,
        item.featured ? 1 : 0,
        item.signature ? 1 : 0,
        item.dietaryNote,
        JSON.stringify(item.customizations)
      );
    }
  }

  // Seed gallery if empty
  const galCount = (db.prepare('SELECT COUNT(*) as c FROM gallery_images').get() as { c: number }).c;
  if (galCount === 0) {
    const insertGal = db.prepare(
      'INSERT INTO gallery_images (id, title, caption, category, image, aspect, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const g of INITIAL_GALLERY) {
      insertGal.run(g.id, g.title, g.caption, g.category, g.image, g.aspect, g.displayOrder);
    }
  }

  // Seed KV store (site_content & store_settings)
  if (!db.prepare('SELECT key FROM kv_store WHERE key = ?').get('site_content')) {
    db.prepare('INSERT INTO kv_store (key, value_json) VALUES (?, ?)').run(
      'site_content',
      JSON.stringify(INITIAL_SITE_CONTENT)
    );
  }
  if (!db.prepare('SELECT key FROM kv_store WHERE key = ?').get('store_settings')) {
    db.prepare('INSERT INTO kv_store (key, value_json) VALUES (?, ?)').run(
      'store_settings',
      JSON.stringify(INITIAL_SETTINGS)
    );
  }

  // Seed orders if empty
  const ordCount = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
  if (ordCount === 0) {
    for (const o of buildSeedOrders()) {
      insertOrder(o);
    }
  }

  // Seed reservations if empty
  const resCount = (db.prepare('SELECT COUNT(*) as c FROM reservations').get() as { c: number }).c;
  if (resCount === 0) {
    for (const r of buildSeedReservations()) {
      insertReservation(r);
    }
  }

  // Seed demo admin account (password hashed with scrypt; matches Demo Access panel on /admin/login)
  const adminCount = (db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as { c: number }).c;
  if (adminCount === 0) {
    const { hash, salt } = hashPassword('BrewButter@123');
    db.prepare(
      'INSERT INTO admin_users (id, email, name, password_hash, password_salt) VALUES (?, ?, ?, ?, ?)'
    ).run('admin-1', 'admin@brewandbutter.demo', 'Café Manager', hash, salt);
  }
}

// ---------- Repository helpers ----------

export function getAllCategories(onlyVisible = false): MenuCategory[] {
  const sql = onlyVisible
    ? 'SELECT * FROM categories WHERE visible = 1 ORDER BY display_order ASC'
    : 'SELECT * FROM categories ORDER BY display_order ASC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: String(r.description),
    displayOrder: Number(r.display_order),
    visible: Boolean(r.visible),
  }));
}

export function getAllMenuItems(onlyVisibleCategories = false): MenuItem[] {
  const sql = onlyVisibleCategories
    ? `SELECT m.* FROM menu_items m
       JOIN categories c ON c.id = m.category_id
       WHERE c.visible = 1
       ORDER BY c.display_order ASC, m.name ASC`
    : `SELECT m.* FROM menu_items m
       LEFT JOIN categories c ON c.id = m.category_id
       ORDER BY COALESCE(c.display_order, 99) ASC, m.name ASC`;
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map(rowToMenuItem);
}

export function getMenuItemById(id: string): MenuItem | null {
  const r = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return r ? rowToMenuItem(r) : null;
}

function rowToMenuItem(r: Record<string, unknown>): MenuItem {
  return {
    id: String(r.id),
    categoryId: String(r.category_id),
    name: String(r.name),
    slug: String(r.slug),
    price: Number(r.price),
    description: String(r.description),
    image: String(r.image),
    available: Boolean(r.available),
    featured: Boolean(r.featured),
    signature: Boolean(r.signature),
    isVegetarian: true,
    isEggless: true,
    dietaryNote: String(r.dietary_note),
    customizations: JSON.parse(String(r.customizations_json || '[]')),
  };
}

export function upsertMenuItem(item: MenuItem): void {
  db.prepare(`
    INSERT INTO menu_items (
      id, category_id, name, slug, price, description, image,
      available, featured, signature, dietary_note, customizations_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      category_id = excluded.category_id,
      name = excluded.name,
      slug = excluded.slug,
      price = excluded.price,
      description = excluded.description,
      image = excluded.image,
      available = excluded.available,
      featured = excluded.featured,
      signature = excluded.signature,
      dietary_note = excluded.dietary_note,
      customizations_json = excluded.customizations_json
  `).run(
    item.id,
    item.categoryId,
    item.name,
    item.slug,
    item.price,
    item.description,
    item.image,
    item.available ? 1 : 0,
    item.featured ? 1 : 0,
    item.signature ? 1 : 0,
    item.dietaryNote || '100% Vegetarian · Eggless',
    JSON.stringify(item.customizations || [])
  );
}

export function deleteMenuItem(id: string): boolean {
  const res = db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function updateCategoryVisibility(id: string, visible: boolean): boolean {
  const res = db.prepare('UPDATE categories SET visible = ? WHERE id = ?').run(visible ? 1 : 0, id);
  return Number(res.changes) > 0;
}

export function categoryExists(id: string): boolean {
  return Boolean(db.prepare('SELECT 1 FROM categories WHERE id = ?').get(id));
}

export function getSiteContent(): SiteContent {
  const row = db.prepare('SELECT value_json FROM kv_store WHERE key = ?').get('site_content') as { value_json: string };
  return JSON.parse(row.value_json);
}

export function saveSiteContent(content: SiteContent): void {
  db.prepare('INSERT OR REPLACE INTO kv_store (key, value_json) VALUES (?, ?)').run(
    'site_content',
    JSON.stringify(content)
  );
}

export function getStoreSettings(): StoreSettings {
  const row = db.prepare('SELECT value_json FROM kv_store WHERE key = ?').get('store_settings') as { value_json: string };
  return JSON.parse(row.value_json);
}

export function saveStoreSettings(settings: StoreSettings): void {
  db.prepare('INSERT OR REPLACE INTO kv_store (key, value_json) VALUES (?, ?)').run(
    'store_settings',
    JSON.stringify(settings)
  );
}

export function getAllGalleryImages(): GalleryImage[] {
  const rows = db.prepare('SELECT * FROM gallery_images ORDER BY display_order ASC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    caption: String(r.caption),
    category: String(r.category) as GalleryImage['category'],
    image: String(r.image),
    aspect: String(r.aspect) as GalleryImage['aspect'],
    displayOrder: Number(r.display_order),
  }));
}

export function insertGalleryImage(img: Omit<GalleryImage, 'displayOrder'> & { displayOrder?: number }): GalleryImage {
  db.exec('BEGIN IMMEDIATE');
  try {
    const row = db.prepare('SELECT COALESCE(MAX(display_order), 0) + 1 AS next_order FROM gallery_images').get() as {
      next_order: number;
    };
    const nextOrder = Number(row.next_order || 1);
    db.prepare(
      'INSERT INTO gallery_images (id, title, caption, category, image, aspect, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(img.id, img.title, img.caption, img.category, img.image, img.aspect, nextOrder);
    db.exec('COMMIT');
    return { ...img, displayOrder: nextOrder };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    throw err;
  }
}

export function deleteGalleryImage(id: string): boolean {
  const res = db.prepare('DELETE FROM gallery_images WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function insertOrder(o: Order): void {
  db.prepare(`
    INSERT INTO orders (
      id, order_number, lookup_token, customer_name, customer_phone, customer_email,
      fulfilment_type, pickup_time_slot, delivery_address, delivery_area,
      payment_method, payment_status, status, items_json,
      subtotal, tax_amount, delivery_fee, total, estimated_prep_minutes,
      notes, is_seeded, created_at, updated_at, status_history_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    o.id,
    o.orderNumber,
    o.lookupToken,
    o.customerName,
    o.customerPhone,
    o.customerEmail || null,
    o.fulfilmentType,
    o.pickupTimeSlot || null,
    o.deliveryAddress || null,
    o.deliveryArea || null,
    o.paymentMethod,
    o.paymentStatus,
    o.status,
    JSON.stringify(o.items),
    o.subtotal,
    o.taxAmount,
    o.deliveryFee,
    o.total,
    o.estimatedPrepMinutes,
    o.notes || null,
    o.isSeeded ? 1 : 0,
    o.createdAt,
    o.updatedAt,
    JSON.stringify(o.statusHistory)
  );
}

function rowToOrder(r: Record<string, unknown>): Order {
  return {
    id: String(r.id),
    orderNumber: String(r.order_number),
    lookupToken: String(r.lookup_token),
    customerName: String(r.customer_name),
    customerPhone: String(r.customer_phone),
    customerEmail: r.customer_email ? String(r.customer_email) : undefined,
    fulfilmentType: String(r.fulfilment_type) as Order['fulfilmentType'],
    pickupTimeSlot: r.pickup_time_slot ? String(r.pickup_time_slot) : undefined,
    deliveryAddress: r.delivery_address ? String(r.delivery_address) : undefined,
    deliveryArea: r.delivery_area ? String(r.delivery_area) : undefined,
    paymentMethod: String(r.payment_method) as Order['paymentMethod'],
    paymentStatus: String(r.payment_status) as Order['paymentStatus'],
    status: String(r.status) as Order['status'],
    items: JSON.parse(String(r.items_json || '[]')),
    subtotal: Number(r.subtotal),
    taxAmount: Number(r.tax_amount),
    deliveryFee: Number(r.delivery_fee),
    total: Number(r.total),
    estimatedPrepMinutes: Number(r.estimated_prep_minutes),
    notes: r.notes ? String(r.notes) : undefined,
    isSeeded: Boolean(r.is_seeded),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    statusHistory: JSON.parse(String(r.status_history_json || '[]')),
  };
}

export function getAllOrders(): Order[] {
  const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map(rowToOrder);
}

export function getOrderById(id: string): Order | null {
  const r = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return r ? rowToOrder(r) : null;
}

export function getOrderByNumberAndToken(orderNumber: string, token: string): Order | null {
  const r = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)').get(orderNumber.trim()) as Record<string, unknown> | undefined;
  if (!r) return null;
  const stored = Buffer.from(String(r.lookup_token));
  const supplied = Buffer.from(token.trim());
  if (stored.length !== supplied.length) return null;
  if (!crypto.timingSafeEqual(stored, supplied)) return null;
  return rowToOrder(r);
}

export function updateOrder(o: Order): void {
  db.prepare(`
    UPDATE orders SET
      payment_status = ?,
      status = ?,
      updated_at = ?,
      status_history_json = ?
    WHERE id = ?
  `).run(o.paymentStatus, o.status, o.updatedAt, JSON.stringify(o.statusHistory), o.id);
}

export function createOrderWithUniqueNumber(buildOrder: (orderNumber: string) => Order): Order {
  db.exec('BEGIN IMMEDIATE');
  try {
    const checkStmt = db.prepare('SELECT 1 FROM orders WHERE order_number = ?');
    let candidate: string | null = null;

    for (let i = 0; i < 20; i++) {
      const next = `BB-${crypto.randomInt(3000, 10000)}`;
      if (!checkStmt.get(next)) {
        candidate = next;
        break;
      }
    }
    if (!candidate) {
      for (let i = 0; i < 10; i++) {
        const next = `BB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        if (!checkStmt.get(next)) {
          candidate = next;
          break;
        }
      }
    }
    if (!candidate) {
      throw new ReferenceGenerationError('Unable to allocate a unique order number. Please retry.');
    }

    const order = buildOrder(candidate);
    insertOrder(order);
    db.exec('COMMIT');
    return order;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    if (err instanceof ReferenceGenerationError) throw err;
    throw err;
  }
}

export function createReservationAtomic(params: {
  customerName: string;
  customerPhone: string;
  date: string;
  timeSlot: string;
  guests: number;
  specialRequests?: string;
  maxGuestsPerSlot: number;
}): Reservation {
  db.exec('BEGIN IMMEDIATE');
  try {
    const row = db
      .prepare(
        `SELECT COALESCE(SUM(guests), 0) as total_guests
         FROM reservations
         WHERE date = ? AND time_slot = ? AND status IN ('Pending', 'Confirmed')`
      )
      .get(params.date, params.timeSlot) as { total_guests: number };

    const alreadyBooked = Number(row?.total_guests || 0);
    if (alreadyBooked + params.guests > params.maxGuestsPerSlot) {
      const left = Math.max(0, params.maxGuestsPerSlot - alreadyBooked);
      throw new CapacityExceededError(left, params.timeSlot);
    }

    const checkRefStmt = db.prepare('SELECT 1 FROM reservations WHERE booking_ref = ?');
    let bookingRef: string | null = null;
    for (let i = 0; i < 20; i++) {
      const next = `BB-RES-${crypto.randomInt(1000, 10000)}`;
      if (!checkRefStmt.get(next)) {
        bookingRef = next;
        break;
      }
    }
    if (!bookingRef) {
      for (let i = 0; i < 10; i++) {
        const next = `BB-RES-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        if (!checkRefStmt.get(next)) {
          bookingRef = next;
          break;
        }
      }
    }
    if (!bookingRef) {
      throw new ReferenceGenerationError('Unable to allocate a unique booking reference. Please retry.');
    }

    const now = new Date().toISOString();
    const reservation: Reservation = {
      id: `res-${crypto.randomUUID()}`,
      bookingRef,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      date: params.date,
      timeSlot: params.timeSlot,
      guests: params.guests,
      specialRequests: params.specialRequests || undefined,
      status: 'Pending',
      isSeeded: false,
      createdAt: now,
      updatedAt: now,
    };

    insertReservation(reservation);
    db.exec('COMMIT');
    return reservation;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    throw err;
  }
}

export function insertReservation(r: Reservation): void {
  db.prepare(`
    INSERT INTO reservations (
      id, booking_ref, customer_name, customer_phone, date, time_slot,
      guests, special_requests, status, is_seeded, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    r.id,
    r.bookingRef,
    r.customerName,
    r.customerPhone,
    r.date,
    r.timeSlot,
    r.guests,
    r.specialRequests || null,
    r.status,
    r.isSeeded ? 1 : 0,
    r.createdAt,
    r.updatedAt
  );
}

function rowToReservation(r: Record<string, unknown>): Reservation {
  return {
    id: String(r.id),
    bookingRef: String(r.booking_ref),
    customerName: String(r.customer_name),
    customerPhone: String(r.customer_phone),
    date: String(r.date),
    timeSlot: String(r.time_slot),
    guests: Number(r.guests),
    specialRequests: r.special_requests ? String(r.special_requests) : undefined,
    status: String(r.status) as Reservation['status'],
    isSeeded: Boolean(r.is_seeded),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export function getAllReservations(): Reservation[] {
  const rows = db.prepare('SELECT * FROM reservations ORDER BY date DESC, time_slot ASC, created_at DESC').all() as Array<Record<string, unknown>>;
  return rows.map(rowToReservation);
}

export function getReservationById(id: string): Reservation | null {
  const r = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return r ? rowToReservation(r) : null;
}

export function updateReservationStatus(id: string, status: Reservation['status']): Reservation | null {
  const now = new Date().toISOString();
  const res = db.prepare('UPDATE reservations SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id);
  if (Number(res.changes) === 0) return null;
  return getReservationById(id);
}

export function getBookedGuestsForDate(date: string): Record<string, number> {
  const rows = db
    .prepare(
      `SELECT time_slot, SUM(guests) as total_guests
       FROM reservations
       WHERE date = ? AND status IN ('Pending', 'Confirmed')
       GROUP BY time_slot`
    )
    .all(date) as Array<{ time_slot: string; total_guests: number }>;
  const map: Record<string, number> = {};
  for (const r of rows) {
    map[r.time_slot] = Number(r.total_guests || 0);
  }
  return map;
}

export function findAdminByEmail(email: string): (AdminUser & { passwordHash: string; passwordSalt: string }) | null {
  const r = db.prepare('SELECT * FROM admin_users WHERE LOWER(email) = LOWER(?)').get(email.trim()) as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: String(r.id),
    email: String(r.email),
    name: String(r.name),
    passwordHash: String(r.password_hash),
    passwordSalt: String(r.password_salt),
  };
}

export function getAdminById(id: string): AdminUser | null {
  const r = db.prepare('SELECT id, email, name FROM admin_users WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!r) return null;
  return { id: String(r.id), email: String(r.email), name: String(r.name) };
}

export function updateAdminAccount(id: string, name: string, newPassword?: string): AdminUser | null {
  if (newPassword) {
    const { hash, salt } = hashPassword(newPassword);
    db.prepare('UPDATE admin_users SET name = ?, password_hash = ?, password_salt = ? WHERE id = ?').run(
      name,
      hash,
      salt,
      id
    );
  } else {
    db.prepare('UPDATE admin_users SET name = ? WHERE id = ?').run(name, id);
  }
  return getAdminById(id);
}

// ---------- Persistent Admin Sessions ----------

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export interface AdminSessionRecord {
  id: string;
  adminId: string;
  csrfToken: string;
  expiresAt: number;
}

export function purgeExpiredAdminSessions(): void {
  db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(Date.now());
}

export function createAdminSession(
  adminId: string,
  ttlMs: number
): { sessionToken: string; csrfToken: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + ttlMs;
  const sessionToken = crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const sessionId = hashSessionToken(sessionToken);

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(now);
    db.prepare(
      'INSERT INTO admin_sessions (id, admin_id, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(sessionId, adminId, csrfToken, expiresAt, now);
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    throw err;
  }

  return { sessionToken, csrfToken, expiresAt };
}

export function getAdminSession(sessionToken: string): AdminSessionRecord | null {
  const sessionId = hashSessionToken(sessionToken);
  const row = db
    .prepare('SELECT id, admin_id, csrf_token, expires_at FROM admin_sessions WHERE id = ?')
    .get(sessionId) as Record<string, unknown> | undefined;
  if (!row) return null;

  const expiresAt = Number(row.expires_at);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE id = ?').run(sessionId);
    return null;
  }

  return {
    id: String(row.id),
    adminId: String(row.admin_id),
    csrfToken: String(row.csrf_token),
    expiresAt,
  };
}

export function deleteAdminSession(sessionToken: string): void {
  const sessionId = hashSessionToken(sessionToken);
  db.prepare('DELETE FROM admin_sessions WHERE id = ?').run(sessionId);
}

export function deleteOtherAdminSessions(adminId: string, keepSessionToken?: string): void {
  if (keepSessionToken) {
    const keepId = hashSessionToken(keepSessionToken);
    db.prepare('DELETE FROM admin_sessions WHERE admin_id = ? AND id != ?').run(adminId, keepId);
  } else {
    db.prepare('DELETE FROM admin_sessions WHERE admin_id = ?').run(adminId);
  }
}
