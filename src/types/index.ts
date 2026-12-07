export type OrderStatus =
  | 'Pending payment'
  | 'New order'
  | 'Accepted'
  | 'Preparing'
  | 'Ready for pickup'
  | 'Out for delivery'
  | 'Completed'
  | 'Rejected'
  | 'Cancelled'
  | 'Refunded';

export type PaymentStatus = 'Unpaid' | 'Paid (Demo)' | 'Failed (Demo)' | 'Refunded (Demo)';

export type PaymentMethod =
  | 'online_demo'
  | 'cash_pickup'
  | 'upi_cafe'
  | 'cash_delivery';

export type FulfilmentType = 'pickup' | 'delivery';

export type ReservationStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Cancelled'
  | 'Completed'
  | 'No-show';

export interface CustomizationOption {
  id: string;
  label: string;
  priceDelta: number; // INR
}

export interface CustomizationGroup {
  id: string;
  name: string;
  type: 'single' | 'multiple';
  required: boolean;
  options: CustomizationOption[];
}

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  visible: boolean;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  price: number; // INR
  description: string;
  image: string;
  available: boolean;
  featured: boolean;
  signature: boolean;
  isVegetarian: true;
  isEggless: true;
  dietaryNote: string;
  prepNotes?: string;
  customizations: CustomizationGroup[];
}

export interface SelectedCustomization {
  groupId: string;
  groupName: string;
  optionId: string;
  optionLabel: string;
  priceDelta: number;
}

export interface CartItem {
  cartItemKey: string;
  menuItemId: string;
  name: string;
  image: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  selectedCustomizations: SelectedCustomization[];
}

export interface OrderStatusEvent {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  categoryId: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  selectedCustomizations: SelectedCustomization[];
}

export interface Order {
  id: string;
  orderNumber: string;
  lookupToken: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  fulfilmentType: FulfilmentType;
  pickupTimeSlot?: string;
  deliveryAddress?: string;
  deliveryArea?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  total: number;
  estimatedPrepMinutes: number;
  notes?: string;
  isSeeded: boolean;
  createdAt: string;
  updatedAt: string;
  statusHistory: OrderStatusEvent[];
}

export interface Reservation {
  id: string;
  bookingRef: string;
  customerName: string;
  customerPhone: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  guests: number;
  specialRequests?: string;
  status: ReservationStatus;
  isSeeded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryImage {
  id: string;
  title: string;
  caption: string;
  category: 'Coffee' | 'Pastries' | 'Desserts' | 'Interiors' | 'Atmosphere';
  image: string;
  aspect: 'tall' | 'wide' | 'square';
  displayOrder: number;
}

export interface Testimonial {
  id: string;
  author: string;
  role: string;
  quote: string;
  favoriteItem: string;
}

export interface SeasonalSpecial {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  priceLabel: string;
  menuItemId?: string;
  image: string;
}

export interface SiteContent {
  heroHeadline: string;
  heroSubheadline: string;
  heroDescription: string;
  promoBannerEnabled: boolean;
  promoBannerText: string;
  featuredItemIds: string[];
  signatureItemIds: string[];
  seasonalSpecials: SeasonalSpecial[];
  testimonials: Testimonial[];
  footerTagline: string;
  footerNote: string;
}

export interface DeliveryArea {
  name: string;
  fee: number;
}

export interface StoreSettings {
  cafeName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  openingHours: {
    weekdays: string;
    weekends: string;
  };
  prepTimeMinutes: number;
  taxRatePercent: number;
  pickupEnabled: boolean;
  pickupSlots: string[];
  deliveryEnabled: boolean;
  deliveryFeeDefault: number;
  deliveryAreas: DeliveryArea[];
  paymentMethods: {
    onlineDemo: boolean;
    cashPickup: boolean;
    upiCafe: boolean;
    cashDelivery: boolean;
  };
  reservationSlots: string[];
  maxGuestsPerSlot: number;
  maxPartySize: number;
  blockedDates: string[];
}

export interface CustomerSummary {
  phone: string;
  name: string;
  email?: string;
  totalOrders: number;
  totalSpent: number;
  totalReservations: number;
  lastActivity: string;
  isSeededOnly: boolean;
  orders: Array<{
    id: string;
    orderNumber: string;
    total: number;
    status: OrderStatus;
    createdAt: string;
    isSeeded: boolean;
  }>;
  reservations: Array<{
    id: string;
    bookingRef: string;
    date: string;
    timeSlot: string;
    guests: number;
    status: ReservationStatus;
    isSeeded: boolean;
  }>;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

export interface BootstrapPayload {
  categories: MenuCategory[];
  menuItems: MenuItem[];
  siteContent: SiteContent;
  settings: StoreSettings;
  gallery: GalleryImage[];
}
