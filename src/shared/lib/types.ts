// FILE: src/lib/types.ts

export type ID = string;

/* -------------------------------------------------------------------------- */
/*  Catalog                                                                    */
/* -------------------------------------------------------------------------- */

export type ProductStatus = 'active' | 'draft' | 'archived';

export interface ProductOption {
  name: string;          // e.g. "Size"
  values: string[];      // e.g. ["S", "M", "L"]
}

export interface Product {
  id: ID;
  name: string;
  slug: string;
  sku: string;
  description: string;
  shortDescription: string;
  price: number;
  compareAtPrice: number;  // 0 = no "was" price
  cost: number;            // internal, never shown to shoppers
  images: string[];
  /** GLB URL for the 3D try-on (Firebase Storage). Products without it use the 2D path. */
  model3d?: string;
  /** Optional product video (direct MP4/WebM URL). */
  videoUrl?: string;
  /** Storefront section (Cagua, Mangaze, ...). '' = none. */
  sectionId?: string;
  sectionName?: string;
  categoryId: string;
  categoryName: string;
  /** Google account of the seller who owns this listing. '' = the platform's own. */
  sellerId: string;
  /** Shop name shown to shoppers, denormalised so listings need no extra read. */
  sellerName: string;
  tags: string[];
  options: ProductOption[];
  stock: number;
  trackStock: boolean;
  status: ProductStatus;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  rating: number;
  reviewCount: number;
  soldCount: number;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface Category {
  id: ID;
  name: string;
  slug: string;
  description: string;
  image: string;
  icon: string;
  featured: boolean;
  order: number;
  createdAt: number;
}

/* -------------------------------------------------------------------------- */
/*  Orders                                                                     */
/* -------------------------------------------------------------------------- */

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

export interface OrderItem {
  productId: ID;
  name: string;
  image: string;
  price: number;
  qty: number;
  variant: string;
  /** Which seller has to fulfil this line. */
  sellerId: string;
  sellerName: string;
}

export interface OrderEvent {
  at: number;
  status: OrderStatus | 'note';
  by: string;
  note: string;
}

export interface Order {
  id: ID;
  number: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  couponCode: string;
  /** Affiliate agent who referred this order. */
  agentCode?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  city: string;
  notes: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  timeline: OrderEvent[];
  /**
   * Every seller with a line in this order. Denormalised because Firestore
   * cannot filter on the contents of an array of objects — this is what a
   * seller's `array-contains` query and the security rules both read.
   */
  sellerIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Customer {
  id: ID;               // the e-mail address
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  orderCount: number;
  totalSpent: number;
  createdAt: number;
  lastOrderAt: number;
}

export interface Coupon {
  id: ID;               // the code, upper-cased
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  usageLimit: number;   // 0 = unlimited
  used: number;
  active: boolean;
  expiresAt: number;    // 0 = never
  /** Seller who created it. Only they and the owner may edit it. */
  sellerId: string;
  createdAt: number;
}

export interface Message {
  id: ID;
  name: string;
  email: string;
  phone: string;
  subject: string;
  body: string;
  read: boolean;
  createdAt: number;
}

export interface Subscriber {
  id: ID;
  email: string;
  createdAt: number;
}

/* -------------------------------------------------------------------------- */
/*  Administrators                                                             */
/* -------------------------------------------------------------------------- */

export type AdminRole = 'owner' | 'admin' | 'seller';

export interface AdminUser {
  id: ID;               // the e-mail address, lower-cased
  email: string;
  name: string;
  photoURL: string;
  role: AdminRole;
  disabled: boolean;
  addedBy: string;
  addedAt: number;
  lastLogin: number;

  /* Seller profile — filled in by the seller themselves. */
  shopName: string;
  phone: string;
  about: string;
  logoUrl: string;
  profileComplete: boolean;
}

export interface ActivityEntry {
  id: ID;
  actor: string;
  action: string;
  target: string;
  at: number;
}

/* -------------------------------------------------------------------------- */
/*  Store settings — every one of these is editable from the dashboard         */
/* -------------------------------------------------------------------------- */

export interface LinkItem {
  label: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: LinkItem[];
}

export interface ValueProp {
  icon: string;
  title: string;
  text: string;
}

export interface Testimonial {
  name: string;
  role: string;
  avatar: string;
  quote: string;
  rating: number;
}

export interface PromoBanner {
  enabled: boolean;
  eyebrow: string;
  title: string;
  text: string;
  image: string;
  ctaText: string;
  ctaLink: string;
}

export interface HeroSlide {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  ctaText: string;
  ctaLink: string;
  ctaSecondaryText: string;
  ctaSecondaryLink: string;
}

export interface StoreSettings {
  /* Identity */
  storeName: string;
  tagline: string;
  logoUrl: string;
  currency: string;
  currencySymbol: string;
  currencyPosition: 'before' | 'after';
  locale: string;

  /* Theme */
  brandColor: string;
  accentColor: string;
  surface: 'light' | 'dark';
  radius: number;
  headingFont: string;

  /* Announcement bar */
  announcement: { enabled: boolean; text: string; link: string; bg: string; color: string };

  /* Home page */
  hero: { enabled: boolean; autoplay: boolean; interval: number; slides: HeroSlide[] };
  categoriesSection: { enabled: boolean; title: string; subtitle: string };
  featuredSection: { enabled: boolean; title: string; subtitle: string; limit: number };
  newArrivalsSection: { enabled: boolean; title: string; subtitle: string; limit: number };
  bestSellersSection: { enabled: boolean; title: string; subtitle: string; limit: number };
  promoA: PromoBanner;
  promoB: PromoBanner;
  valuePropsSection: { enabled: boolean; items: ValueProp[] };
  testimonialsSection: { enabled: boolean; title: string; subtitle: string; items: Testimonial[] };
  newsletterSection: { enabled: boolean; title: string; subtitle: string; buttonText: string };
  sectionOrder: string[];

  /* Commerce */
  shipping: {
    enabled: boolean;
    flatRate: number;
    freeOver: number;
    note: string;
    /**
     * Strip shown across the storefront. `{amount}` in the text is replaced
     * with the free-delivery threshold, formatted in the store currency, so
     * the banner can never drift out of sync with the actual rule.
     */
    banner: { enabled: boolean; text: string; bg: string; color: string };
  };
  tax: { enabled: boolean; rate: number; label: string };
  payments: { cod: boolean; mobileMoney: boolean; card: boolean; bank: boolean; instructions: string };
  checkout: { requirePhone: boolean; allowNotes: boolean; minOrder: number };
  /** true = no cart/checkout; shoppers order by WhatsApp. */
  whatsappOnly: boolean;
  /** Admin-edited translations: language -> key -> text. Empty string = use the built-in text. */
  translations: Record<string, Record<string, string>>;

  /**
   * Trust promises shown on every product page, the returns page and the About
   * page. They exist to make a first purchase from an unknown shop feel safe.
   */
  trust: {
    enabled: boolean;
    /** Area where cash/MoMo on delivery is offered, e.g. "Kigali". '' hides the badge. */
    codArea: string;
    /** "Don't like it, don't pay": the shopper can refuse the item at the door. */
    guarantee: boolean;
    /** Days a shopper has to exchange an item. 0 hides the exchange promise. */
    exchangeDays: number;
    /** Founder video (YouTube, TikTok, Instagram or a direct MP4) shown on About. */
    founderVideoUrl: string;
    founderName: string;
    founderNote: string;
    /** Pickup point shown next to the address, e.g. "Kigali Heights, ground floor". */
    pickupPoint: string;
  };

  /**
   * Discounts that make a first and a second order easier. Only the best one
   * applies. In WhatsApp mode they are written into the order message.
   */
  offers: {
    /** Class, church youth group or sports team ordering together. */
    group: { enabled: boolean; minItems: number; percent: number };
    /** Shopper who ordered before on this device. */
    repeat: { enabled: boolean; percent: number };
    /** Shopper who came from a friend's invite link (?f=CODE). The friend gets the same on their next order. */
    referral: { enabled: boolean; percent: number };
  };

  /* Contact & social */
  contact: { phone: string; whatsapp: string; email: string; address: string; hours: string; mapUrl: string };
  social: { facebook: string; instagram: string; twitter: string; tiktok: string; youtube: string; linkedin: string };

  /* Footer & SEO */
  footer: { about: string; columns: FooterColumn[]; copyright: string; paymentNote: string };
  seo: { title: string; description: string; ogImage: string };

  /* Kill switch */
  maintenance: { enabled: boolean; title: string; message: string };

  updatedAt: number;
  updatedBy: string;
}


export interface Section {
  id: ID;
  name: string;
  slug: string;
  description: string;
  image: string;
  enabled: boolean;
  showOnHome: boolean;
  order: number;
  createdAt: number;
}
