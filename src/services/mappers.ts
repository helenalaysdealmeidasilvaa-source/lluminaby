import {
  Coupon,
  HeroTheme,
  NecessaireGroup,
  Order,
  OrderAddress,
  OrderItemSnapshot,
  OrderStatus,
  PaymentPreference,
  Product,
  ProductVariant,
  Review,
  ReviewStatus,
  StoreSettings,
} from '@/types/lumina';
import { STORE_SETTINGS_DEFAULT } from '@/data/demo-data';

export interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  short_description?: string | null;
  description?: string | null;
  how_to_use?: string | null;
  ingredients?: string | null;
  care_notes?: string | null;
  price: number | string;
  compare_at_price?: number | string | null;
  promo_price?: number | string | null;
  promo_active?: boolean | null;
  promo_label?: string | null;
  stock: number;
  low_stock_threshold?: number | null;
  badge?: string | null;
  image_cutout_url: string;
  image_original_url: string;
  is_active: boolean;
  is_featured_hero: boolean;
  hero_order?: number | null;
  hero_keyword?: string | null;
  hero_theme?: HeroTheme | null;
  necessaire_group?: string | null;
  is_bestseller?: boolean | null;
  is_new?: boolean | null;
  categories?: { name: string; slug: string } | Array<{ name: string; slug: string }> | null;
  brands?: { name: string; slug: string } | Array<{ name: string; slug: string }> | null;
  product_variants?: Array<{
    id: string;
    name: string;
    sku?: string | null;
    color_hex?: string | null;
    price_override?: number | string | null;
    stock: number;
    is_active?: boolean;
    sort_order?: number;
  }> | null;
}

function unwrapRelation<T>(rel: T | T[] | null | undefined): T | null {
  if (!rel) return null;
  return Array.isArray(rel) ? rel[0] ?? null : rel;
}

export function mapDbProductToProduct(row: DbProductRow): Product {
  const cat = unwrapRelation(row.categories);
  const brand = unwrapRelation(row.brands);
  const variants: ProductVariant[] = (row.product_variants ?? [])
    .filter((v) => v.is_active !== false)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku ?? undefined,
      colorHex: v.color_hex ?? undefined,
      priceOverride:
        v.price_override !== null && v.price_override !== undefined
          ? Number(v.price_override)
          : null,
      stock: Number(v.stock ?? 0),
    }));

  const validBadges = ['Novo', 'Favorito', 'Promoção'];
  const badge =
    row.badge && validBadges.includes(row.badge)
      ? (row.badge as 'Novo' | 'Favorito' | 'Promoção')
      : null;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: brand?.name ?? 'LUMINÁ',
    category: cat?.name ?? 'Maquiagem',
    categorySlug: cat?.slug ?? 'maquiagem',
    shortDescription: row.short_description ?? '',
    description: row.description ?? '',
    howToUse: row.how_to_use ?? '',
    ingredients: row.ingredients || undefined,
    careNotes: row.care_notes || undefined,
    price: Number(row.price),
    compareAtPrice:
      row.compare_at_price !== null && row.compare_at_price !== undefined
        ? Number(row.compare_at_price)
        : null,
    promoPrice:
      row.promo_price !== null && row.promo_price !== undefined
        ? Number(row.promo_price)
        : null,
    promoActive: Boolean(row.promo_active),
    promoLabel: row.promo_label ?? null,
    stock: Number(row.stock ?? 0),
    lowStockThreshold: Number(row.low_stock_threshold ?? 3),
    badge,
    imageCutout: row.image_cutout_url,
    imageOriginal: row.image_original_url,
    isActive: Boolean(row.is_active),
    isFeaturedHero: Boolean(row.is_featured_hero),
    heroOrder: row.hero_order ?? undefined,
    heroKeyword: row.hero_keyword ?? undefined,
    heroTheme: row.hero_theme ?? undefined,
    necessaireGroup: (row.necessaire_group as NecessaireGroup) || undefined,
    isBestseller: Boolean(row.is_bestseller),
    isNew: Boolean(row.is_new),
    variants,
  };
}

export interface DbOrderRow {
  id: string;
  code: string;
  customer_name: string;
  customer_whatsapp: string;
  whatsapp_consent: boolean;
  delivery_type: 'entrega' | 'retirada';
  delivery_address?: OrderAddress | null;
  payment_preference: PaymentPreference;
  coupon_code?: string | null;
  subtotal: number | string;
  discount_amount: number | string;
  delivery_fee: number | string;
  estimated_total: number | string;
  notes?: string | null;
  status: OrderStatus;
  created_at: string;
  order_items?: Array<{
    product_id: string | null;
    variant_id: string | null;
    product_name_snapshot: string;
    variant_name_snapshot?: string | null;
    image_url_snapshot?: string | null;
    unit_price_snapshot: number | string;
    quantity: number;
    line_total: number | string;
  }> | null;
}

export function mapDbOrderToOrder(row: DbOrderRow): Order {
  const items: OrderItemSnapshot[] = (row.order_items ?? []).map((item) => ({
    productId: item.product_id ?? '',
    variantId: item.variant_id ?? null,
    productName: item.product_name_snapshot,
    variantName: item.variant_name_snapshot ?? null,
    imageUrl: item.image_url_snapshot ?? '',
    unitPrice: Number(item.unit_price_snapshot),
    quantity: Number(item.quantity),
    lineTotal: Number(item.line_total),
  }));

  return {
    id: row.id,
    code: row.code,
    customerName: row.customer_name,
    customerWhatsapp: row.customer_whatsapp,
    whatsappConsent: Boolean(row.whatsapp_consent),
    deliveryType: row.delivery_type,
    address: row.delivery_address ?? null,
    paymentPreference: row.payment_preference,
    couponCode: row.coupon_code ?? null,
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount),
    deliveryFee: Number(row.delivery_fee),
    estimatedTotal: Number(row.estimated_total),
    notes: row.notes ?? undefined,
    status: row.status,
    items,
    createdAt: row.created_at,
  };
}

export interface DbReviewRow {
  id: string;
  product_id: string | null;
  author_name: string;
  rating: number;
  title?: string | null;
  comment: string;
  photo_url?: string | null;
  is_verified_purchase: boolean;
  is_demo: boolean;
  status: ReviewStatus;
  store_reply?: string | null;
  created_at: string;
}

export function mapDbReviewToReview(row: DbReviewRow): Review {
  return {
    id: row.id,
    productId: row.product_id ?? null,
    authorName: row.author_name,
    rating: Number(row.rating),
    title: row.title ?? undefined,
    comment: row.comment,
    photoUrl: row.photo_url ?? null,
    isVerifiedPurchase: Boolean(row.is_verified_purchase),
    isDemo: Boolean(row.is_demo),
    status: row.status,
    storeReply: row.store_reply ?? null,
    createdAt: row.created_at,
  };
}

export interface DbStoreSettingsRow {
  store_name?: string | null;
  instagram_handle?: string | null;
  whatsapp_number?: string | null;
  hide_public_whatsapp?: boolean | null;
  city_area?: string | null;
  business_hours?: string | null;
  announcement_text?: string | null;
  pix_discount_percent?: number | string | null;
  free_delivery_threshold?: number | string | null;
  default_delivery_fee?: number | string | null;
  pickup_enabled?: boolean | null;
  delivery_enabled?: boolean | null;
  about_text?: string | null;
  delivery_policy?: string | null;
  returns_policy?: string | null;
  demo_mode?: boolean | null;
}

export function mapDbSettingsToSettings(row: DbStoreSettingsRow): StoreSettings {
  return {
    name: row.store_name ?? STORE_SETTINGS_DEFAULT.name,
    instagram: row.instagram_handle ?? STORE_SETTINGS_DEFAULT.instagram,
    whatsapp: row.whatsapp_number ?? '',
    hidePublicWhatsapp: row.hide_public_whatsapp ?? true,
    city: row.city_area ?? STORE_SETTINGS_DEFAULT.city,
    businessHours: row.business_hours ?? STORE_SETTINGS_DEFAULT.businessHours,
    announcementText:
      row.announcement_text ?? STORE_SETTINGS_DEFAULT.announcementText,
    pixDiscountPercent: Number(row.pix_discount_percent ?? 0),
    freeDeliveryThreshold:
      row.free_delivery_threshold !== null &&
      row.free_delivery_threshold !== undefined
        ? Number(row.free_delivery_threshold)
        : null,
    deliveryFee:
      row.default_delivery_fee !== null && row.default_delivery_fee !== undefined
        ? Number(row.default_delivery_fee)
        : null,
    pickupEnabled: row.pickup_enabled ?? true,
    deliveryEnabled: row.delivery_enabled ?? true,
    aboutText: row.about_text ?? STORE_SETTINGS_DEFAULT.aboutText,
    deliveryPolicy:
      row.delivery_policy ?? STORE_SETTINGS_DEFAULT.deliveryPolicy,
    returnsPolicy: row.returns_policy ?? STORE_SETTINGS_DEFAULT.returnsPolicy,
    demoMode: row.demo_mode ?? false,
  };
}

export interface DbCouponRow {
  code: string;
  discount_percent: number | string;
  min_order_value: number | string;
  is_active: boolean;
}

export function mapDbCouponToCoupon(row: DbCouponRow): Coupon {
  return {
    code: row.code,
    discountPercent: Number(row.discount_percent),
    minOrderValue: Number(row.min_order_value),
    isActive: Boolean(row.is_active),
  };
}
