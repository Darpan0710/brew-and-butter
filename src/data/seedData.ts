import { getIstDateKey, shiftIstDateKey } from '../lib/ist';
import type {
  GalleryImage,
  MenuCategory,
  MenuItem,
  Order,
  Reservation,
  SiteContent,
  StoreSettings,
} from '../types';
import snapshot from './seedSnapshot.json';

interface SeedSnapshot {
  categories: MenuCategory[];
  menuItems: MenuItem[];
  gallery: GalleryImage[];
  siteContent: SiteContent;
  settings: StoreSettings;
}

const typedSnapshot = snapshot as SeedSnapshot;

export const INITIAL_CATEGORIES: MenuCategory[] = typedSnapshot.categories;
export const INITIAL_MENU_ITEMS: MenuItem[] = typedSnapshot.menuItems;
export const INITIAL_GALLERY: GalleryImage[] = typedSnapshot.gallery;
export const INITIAL_SITE_CONTENT: SiteContent = typedSnapshot.siteContent;
export const INITIAL_SETTINGS: StoreSettings = typedSnapshot.settings;

// Demo-only local admin credentials (never production authentication)
export const DEMO_ADMIN_DEFAULT = {
  id: 'admin-1',
  email: 'admin@brewandbutter.demo',
  name: 'Café Manager',
  password: 'BrewButter@123',
};

function isoDaysAgo(daysAgo: number, hoursOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(d.getHours() - hoursOffset);
  return d.toISOString();
}

function dateStrOffset(daysFromToday: number): string {
  return shiftIstDateKey(getIstDateKey(new Date()), daysFromToday);
}

export function buildSeedOrders(): Order[] {
  return [
    {
      id: 'ord-seed-1',
      orderNumber: 'BB-2601',
      lookupToken: 'demo8f3a91c2b4e7',
      customerName: 'Aarav Mehta',
      customerPhone: '9825011223',
      customerEmail: 'aarav.mehta@example.demo',
      fulfilmentType: 'pickup',
      pickupTimeSlot: '10:30 AM',
      paymentMethod: 'online_demo',
      paymentStatus: 'Paid (Demo)',
      status: 'Preparing',
      items: [
        {
          menuItemId: 'item-cappuccino',
          name: 'Cappuccino',
          categoryId: 'cat-coffee',
          basePrice: 160,
          unitPrice: 205,
          quantity: 2,
          lineTotal: 410,
          selectedCustomizations: [
            {
              groupId: 'milk',
              groupName: 'Milk Choice',
              optionId: 'oat-milk',
              optionLabel: 'Barista Oat Milk',
              priceDelta: 45,
            },
          ],
        },
        {
          menuItemId: 'item-almond-croissant',
          name: 'Almond Croissant',
          categoryId: 'cat-pastries',
          basePrice: 190,
          unitPrice: 190,
          quantity: 1,
          lineTotal: 190,
          selectedCustomizations: [
            {
              groupId: 'pastry-serve',
              groupName: 'Serving Preference',
              optionId: 'warmed',
              optionLabel: 'Warmed in Oven',
              priceDelta: 0,
            },
          ],
        },
      ],
      subtotal: 600,
      taxAmount: 30,
      deliveryFee: 0,
      total: 630,
      estimatedPrepMinutes: 20,
      notes: 'Extra warm croissant please.',
      isSeeded: true,
      createdAt: isoDaysAgo(0, 1),
      updatedAt: isoDaysAgo(0, 0),
      statusHistory: [
        { status: 'New order', timestamp: isoDaysAgo(0, 1), note: 'Demo online payment verified' },
        { status: 'Accepted', timestamp: isoDaysAgo(0, 1) },
        { status: 'Preparing', timestamp: isoDaysAgo(0, 0), note: 'Pulling espresso shots' },
      ],
    },
    {
      id: 'ord-seed-2',
      orderNumber: 'BB-2602',
      lookupToken: 'demo4c7e20a1f9d5',
      customerName: 'Kavya Nair',
      customerPhone: '9898044556',
      customerEmail: 'kavya.nair@example.demo',
      fulfilmentType: 'pickup',
      pickupTimeSlot: '12:00 PM',
      paymentMethod: 'cash_pickup',
      paymentStatus: 'Unpaid',
      status: 'New order',
      items: [
        {
          menuItemId: 'item-paneer-tikka-sandwich',
          name: 'Paneer Tikka Sandwich',
          categoryId: 'cat-sandwiches',
          basePrice: 240,
          unitPrice: 280,
          quantity: 1,
          lineTotal: 280,
          selectedCustomizations: [
            {
              groupId: 'sandwich-addons',
              groupName: 'Customise Your Meal',
              optionId: 'extra-cheese',
              optionLabel: 'Extra Aged Cheddar / Mozzarella',
              priceDelta: 40,
            },
          ],
        },
        {
          menuItemId: 'item-spanish-latte',
          name: 'Spanish Latte',
          categoryId: 'cat-cold-coffee',
          basePrice: 210,
          unitPrice: 210,
          quantity: 1,
          lineTotal: 210,
          selectedCustomizations: [],
        },
      ],
      subtotal: 490,
      taxAmount: 25,
      deliveryFee: 0,
      total: 515,
      estimatedPrepMinutes: 20,
      isSeeded: true,
      createdAt: isoDaysAgo(0, 2),
      updatedAt: isoDaysAgo(0, 2),
      statusHistory: [
        { status: 'New order', timestamp: isoDaysAgo(0, 2), note: 'Cash at pickup — unpaid until collected' },
      ],
    },
    {
      id: 'ord-seed-3',
      orderNumber: 'BB-2603',
      lookupToken: 'demo91ab65e0c3f2',
      customerName: 'Devansh Joshi',
      customerPhone: '9724088991',
      fulfilmentType: 'pickup',
      pickupTimeSlot: '05:30 PM',
      paymentMethod: 'upi_cafe',
      paymentStatus: 'Paid (Demo)',
      status: 'Completed',
      items: [
        {
          menuItemId: 'item-tiramisu',
          name: 'Tiramisu',
          categoryId: 'cat-desserts',
          basePrice: 240,
          unitPrice: 240,
          quantity: 2,
          lineTotal: 480,
          selectedCustomizations: [],
        },
        {
          menuItemId: 'item-flat-white',
          name: 'Flat White',
          categoryId: 'cat-coffee',
          basePrice: 180,
          unitPrice: 180,
          quantity: 2,
          lineTotal: 360,
          selectedCustomizations: [],
        },
      ],
      subtotal: 840,
      taxAmount: 42,
      deliveryFee: 0,
      total: 882,
      estimatedPrepMinutes: 20,
      isSeeded: true,
      createdAt: isoDaysAgo(1, 3),
      updatedAt: isoDaysAgo(1, 2),
      statusHistory: [
        { status: 'New order', timestamp: isoDaysAgo(1, 3) },
        { status: 'Accepted', timestamp: isoDaysAgo(1, 3) },
        { status: 'Preparing', timestamp: isoDaysAgo(1, 2) },
        { status: 'Ready for pickup', timestamp: isoDaysAgo(1, 2) },
        { status: 'Completed', timestamp: isoDaysAgo(1, 2), note: 'UPI payment confirmed at counter' },
      ],
    },
    {
      id: 'ord-seed-4',
      orderNumber: 'BB-2604',
      lookupToken: 'demo77de12b9a4c8',
      customerName: 'Nisha Desai',
      customerPhone: '9825199004',
      customerEmail: 'nisha.desai@example.demo',
      fulfilmentType: 'pickup',
      pickupTimeSlot: '09:30 AM',
      paymentMethod: 'online_demo',
      paymentStatus: 'Paid (Demo)',
      status: 'Completed',
      items: [
        {
          menuItemId: 'item-avocado-toast',
          name: 'Avocado Toast',
          categoryId: 'cat-sandwiches',
          basePrice: 260,
          unitPrice: 260,
          quantity: 1,
          lineTotal: 260,
          selectedCustomizations: [],
        },
        {
          menuItemId: 'item-iced-matcha-latte',
          name: 'Iced Matcha Latte',
          categoryId: 'cat-tea',
          basePrice: 220,
          unitPrice: 265,
          quantity: 1,
          lineTotal: 265,
          selectedCustomizations: [
            {
              groupId: 'milk',
              groupName: 'Milk Choice',
              optionId: 'almond-milk',
              optionLabel: 'Roasted Almond Milk',
              priceDelta: 45,
            },
          ],
        },
        {
          menuItemId: 'item-butter-croissant',
          name: 'Butter Croissant',
          categoryId: 'cat-pastries',
          basePrice: 130,
          unitPrice: 130,
          quantity: 2,
          lineTotal: 260,
          selectedCustomizations: [],
        },
      ],
      subtotal: 785,
      taxAmount: 39,
      deliveryFee: 0,
      total: 824,
      estimatedPrepMinutes: 20,
      isSeeded: true,
      createdAt: isoDaysAgo(2, 4),
      updatedAt: isoDaysAgo(2, 3),
      statusHistory: [
        { status: 'New order', timestamp: isoDaysAgo(2, 4) },
        { status: 'Completed', timestamp: isoDaysAgo(2, 3) },
      ],
    },
    {
      id: 'ord-seed-5',
      orderNumber: 'BB-2605',
      lookupToken: 'demo55bc08e1d7a3',
      customerName: 'Siddharth Shah',
      customerPhone: '9879533210',
      fulfilmentType: 'pickup',
      pickupTimeSlot: '06:30 PM',
      paymentMethod: 'online_demo',
      paymentStatus: 'Paid (Demo)',
      status: 'Completed',
      items: [
        {
          menuItemId: 'item-peri-peri-fries',
          name: 'Peri Peri Fries',
          categoryId: 'cat-sides',
          basePrice: 150,
          unitPrice: 185,
          quantity: 1,
          lineTotal: 185,
          selectedCustomizations: [
            {
              groupId: 'sides-addons',
              groupName: 'Dips & Toppings',
              optionId: 'cheese-sauce',
              optionLabel: 'Warm Cheddar Cheese Dip',
              priceDelta: 35,
            },
          ],
        },
        {
          menuItemId: 'item-new-york-cheesecake',
          name: 'New York Cheesecake',
          categoryId: 'cat-desserts',
          basePrice: 220,
          unitPrice: 220,
          quantity: 1,
          lineTotal: 220,
          selectedCustomizations: [],
        },
        {
          menuItemId: 'item-cold-coffee',
          name: 'Cold Coffee',
          categoryId: 'cat-cold-coffee',
          basePrice: 180,
          unitPrice: 180,
          quantity: 2,
          lineTotal: 360,
          selectedCustomizations: [],
        },
      ],
      subtotal: 765,
      taxAmount: 38,
      deliveryFee: 0,
      total: 803,
      estimatedPrepMinutes: 20,
      isSeeded: true,
      createdAt: isoDaysAgo(4, 2),
      updatedAt: isoDaysAgo(4, 1),
      statusHistory: [
        { status: 'New order', timestamp: isoDaysAgo(4, 2) },
        { status: 'Completed', timestamp: isoDaysAgo(4, 1) },
      ],
    },
  ];
}

export function buildSeedReservations(): Reservation[] {
  return [
    {
      id: 'res-seed-1',
      bookingRef: 'BB-RES-4101',
      customerName: 'Meera Deshmukh',
      customerPhone: '9825066778',
      date: dateStrOffset(0),
      timeSlot: '06:00 PM',
      guests: 4,
      specialRequests: 'Window table if available, quiet corner for catch-up.',
      status: 'Confirmed',
      isSeeded: true,
      createdAt: isoDaysAgo(1, 5),
      updatedAt: isoDaysAgo(1, 3),
    },
    {
      id: 'res-seed-2',
      bookingRef: 'BB-RES-4102',
      customerName: 'Aarav Mehta',
      customerPhone: '9825011223',
      date: dateStrOffset(0),
      timeSlot: '07:30 PM',
      guests: 2,
      specialRequests: 'Anniversary dessert surprise.',
      status: 'Pending',
      isSeeded: true,
      createdAt: isoDaysAgo(0, 3),
      updatedAt: isoDaysAgo(0, 3),
    },
    {
      id: 'res-seed-3',
      bookingRef: 'BB-RES-4103',
      customerName: 'Riya Kulkarni',
      customerPhone: '9898123450',
      date: dateStrOffset(1),
      timeSlot: '10:30 AM',
      guests: 6,
      specialRequests: 'Sunday morning brunch group.',
      status: 'Pending',
      isSeeded: true,
      createdAt: isoDaysAgo(0, 1),
      updatedAt: isoDaysAgo(0, 1),
    },
    {
      id: 'res-seed-4',
      bookingRef: 'BB-RES-4104',
      customerName: 'Nisha Desai',
      customerPhone: '9825199004',
      date: dateStrOffset(-1),
      timeSlot: '04:30 PM',
      guests: 3,
      specialRequests: '',
      status: 'Completed',
      isSeeded: true,
      createdAt: isoDaysAgo(3, 2),
      updatedAt: isoDaysAgo(1, 1),
    },
  ];
}
