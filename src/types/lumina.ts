export type OrderStatus =
  | 'novo'
  | 'aguardando_contato'
  | 'confirmado'
  | 'separando'
  | 'pronto_retirada'
  | 'saiu_entrega'
  | 'entregue'
  | 'cancelado';

export type DeliveryType = 'entrega' | 'retirada';
export type PaymentPreference = 'pix' | 'cartao' | 'dinheiro' | 'combinar';
export type ReviewStatus = 'pendente' | 'aprovada' | 'recusada';
export type NecessaireGroup = 'Skincare' | 'Pele Glow' | 'Olhos' | 'Lábios';

export interface HeroTheme {
  bgA: string;
  bgB: string;
  bgDeep: string;
  glow: string;
  accent: string;
  ink: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku?: string;
  colorHex?: string;
  priceOverride?: number | null;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  howToUse: string;
  ingredients?: string;
  careNotes?: string;
  price: number;
  compareAtPrice?: number | null;
  promoPrice?: number | null;
  promoActive?: boolean;
  promoLabel?: string | null;
  stock: number;
  lowStockThreshold: number;
  badge?: 'Novo' | 'Favorito' | 'Promoção' | null;
  imageCutout: string;
  imageOriginal: string;
  isActive: boolean;
  isFeaturedHero: boolean;
  heroOrder?: number;
  heroKeyword?: string;
  heroTheme?: HeroTheme;
  necessaireGroup?: NecessaireGroup;
  isBestseller?: boolean;
  isNew?: boolean;
  variants: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

export interface CustomerSession {
  id: string;
  fullName: string;
  whatsapp: string;
  verified: boolean;
  marketingOptIn: boolean;
}

export interface OrderAddress {
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  reference?: string;
  bestTime?: string;
}

export interface OrderItemSnapshot {
  productId: string;
  variantId?: string | null;
  productName: string;
  variantName?: string | null;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  code: string;
  customerName: string;
  customerWhatsapp: string;
  whatsappConsent: boolean;
  deliveryType: DeliveryType;
  address?: OrderAddress | null;
  paymentPreference: PaymentPreference;
  couponCode?: string | null;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  estimatedTotal: number;
  notes?: string;
  status: OrderStatus;
  items: OrderItemSnapshot[];
  createdAt: string;
}

export interface Review {
  id: string;
  productId?: string | null;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
  photoUrl?: string | null;
  isVerifiedPurchase: boolean;
  isDemo: boolean;
  status: ReviewStatus;
  storeReply?: string | null;
  createdAt: string;
}

export interface Coupon {
  code: string;
  discountPercent: number;
  minOrderValue: number;
  isActive: boolean;
}

export interface StoreSettings {
  name: string;
  instagram: string;
  whatsapp: string;
  hidePublicWhatsapp: boolean;
  city: string;
  businessHours: string;
  announcementText: string;
  pixDiscountPercent: number;
  freeDeliveryThreshold: number | null;
  deliveryFee: number | null;
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  aboutText: string;
  deliveryPolicy: string;
  returnsPolicy: string;
  demoMode: boolean;
}
