'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEMO_COUPONS,
  DEMO_PRODUCTS,
  DEMO_REVIEWS,
  STORE_SETTINGS_DEFAULT,
} from '@/data/demo-data';
import {
  CartItem,
  Coupon,
  CustomerSession,
  DeliveryType,
  Order,
  OrderAddress,
  OrderItemSnapshot,
  OrderStatus,
  PaymentPreference,
  Product,
  Review,
  ReviewStatus,
  StoreSettings,
} from '@/types/lumina';
import { digitsOnly, generateOrderCode, normalizeText, slugify } from '@/lib/format';
import { getEffectivePrice } from '@/lib/pricing';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  createAdminProductRemote,
  deleteAdminProductRemote,
  fetchAdminProducts,
  fetchPublicProducts,
  updateAdminProductRemote,
} from '@/services/productsService';
import {
  fetchAdminOrders,
  updateAdminOrderStatusRemote,
} from '@/services/ordersService';
import {
  deleteAdminReviewRemote,
  fetchAdminReviews,
  fetchApprovedReviews,
  replyAdminReviewRemote,
  submitReviewRemote,
  updateAdminReviewStatusRemote,
} from '@/services/reviewsService';
import {
  deleteAdminCouponRemote,
  fetchActiveCoupons,
  fetchAdminCoupons,
  fetchAdminSettings,
  fetchPublicStoreSettings,
  saveAdminSettingsRemote,
  toggleAdminCouponRemote,
  upsertAdminCouponRemote,
} from '@/services/settingsService';

const STORAGE_KEY = 'lumina_store_v2';
const LEGACY_STORAGE_KEYS = ['lumina_store_v1', 'lumina_club_members'] as const;

export type ToastType = 'success' | 'info' | 'warning' | 'error';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastState {
  id: string;
  message: string;
  type: ToastType;
  action?: ToastAction;
}

export interface RemovedCartSnapshot {
  item: CartItem;
  productName: string;
  variantName?: string | null;
}

export interface CreateOrderInput {
  customerName: string;
  customerWhatsapp: string;
  whatsappConsent: boolean;
  deliveryType: DeliveryType;
  address?: OrderAddress | null;
  paymentPreference: PaymentPreference;
  notes?: string;
}

export interface CreateOrderResult {
  order: Order;
  duplicate: boolean;
}

interface PersistedState {
  products: Product[];
  cart: CartItem[];
  cartNotes: string;
  favorites: string[];
  customerSession: CustomerSession | null;
  orders: Order[];
  reviews: Review[];
  coupons: Coupon[];
  storeSettings: StoreSettings;
  appliedCouponCode: string | null;
  idempotencyMap: Record<string, string>;
}

interface LuminaStoreContextValue {
  hydrated: boolean;
  supabaseEnabled: boolean;
  refreshAdminData: () => Promise<void>;
  products: Product[];
  cart: CartItem[];
  cartNotes: string;
  favorites: string[];
  customerSession: CustomerSession | null;
  orders: Order[];
  reviews: Review[];
  coupons: Coupon[];
  storeSettings: StoreSettings;
  cartDrawerOpen: boolean;
  appliedCouponCode: string | null;
  appliedCoupon: Coupon | null;
  toast: ToastState | null;
  bagPulseKey: number;
  lastRemovedCartItem: RemovedCartSnapshot | null;

  // Derived cart helpers
  cartCount: number;
  cartSubtotal: number;
  cartDiscount: number;
  cartEstimatedTotal: number;
  getAvailableStock: (product: Product, variantId?: string | null) => number;
  getUnitPrice: (product: Product, variantId?: string | null) => number;
  getVariantLabel: (product: Product, variantId?: string | null) => string | null;

  // Cart actions
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (
    productId: string,
    variantId?: string | null,
    quantity?: number,
    options?: { openDrawer?: boolean; silent?: boolean }
  ) => boolean;
  updateCartQuantity: (
    productId: string,
    variantId: string | null | undefined,
    quantity: number
  ) => void;
  removeFromCart: (productId: string, variantId?: string | null) => void;
  undoRemoveFromCart: () => void;
  clearLastRemoved: () => void;
  clearCart: () => void;
  setCartNotes: (notes: string) => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;

  // Favorites
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;

  // Customer session
  loginCustomer: (session: CustomerSession) => void;
  updateCustomerSession: (partial: Partial<CustomerSession>) => void;
  logoutCustomer: () => void;
  anonymizeAndDeleteCustomerData: () => { ordersAnonymized: number };

  // Orders
  createOrder: (
    input: CreateOrderInput,
    idempotencyKey: string,
    serverOverride?: { id: string; code: string; estimatedTotal?: number }
  ) => CreateOrderResult | null;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;

  // Admin: Products
  addProduct: (product: Omit<Product, 'id' | 'slug'> & { id?: string; slug?: string }) => Product;
  updateProduct: (productId: string, partial: Partial<Product>) => void;
  deleteProduct: (productId: string) => void;
  duplicateProduct: (productId: string) => Product | null;
  adjustStock: (productId: string, variantId: string | null | undefined, nextStock: number) => void;
  applyPromotions: (
    updates: Array<{ productId: string; promoPrice: number; promoLabel: string | null }>,
    apiPayload?: {
      productIds: string[];
      mode: 'percent' | 'fixed';
      value: number;
      promoLabel: string;
    }
  ) => Promise<{ ok: boolean; message?: string }>;
  endPromotions: (productIds: string[]) => Promise<{ ok: boolean; message?: string }>;

  // Admin & Public: Reviews
  addReview: (review: Omit<Review, 'id' | 'createdAt' | 'status'> & { status?: ReviewStatus }) => Review;
  updateReviewStatus: (reviewId: string, status: ReviewStatus) => void;
  replyToReview: (reviewId: string, reply: string) => void;
  deleteReview: (reviewId: string) => void;

  // Admin: Coupons
  upsertCoupon: (coupon: Coupon) => void;
  toggleCoupon: (code: string) => void;
  deleteCoupon: (code: string) => void;

  // Admin: Store settings
  updateStoreSettings: (partial: Partial<StoreSettings>) => void;

  // Reset
  resetDemoData: () => void;

  // Toast
  showToast: (message: string, type?: ToastType, action?: ToastAction) => void;
  dismissToast: () => void;
}

const LuminaStoreContext = createContext<LuminaStoreContextValue | null>(null);

function sameCartLine(
  item: CartItem,
  productId: string,
  variantId?: string | null
): boolean {
  return item.productId === productId && (item.variantId ?? null) === (variantId ?? null);
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function LuminaStoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const supabaseEnabled = isSupabaseConfigured();

  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartNotes, setCartNotesState] = useState<string>('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [customerSession, setCustomerSession] = useState<CustomerSession | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>(DEMO_REVIEWS);
  const [coupons, setCoupons] = useState<Coupon[]>(DEMO_COUPONS);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(STORE_SETTINGS_DEFAULT);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [idempotencyMap, setIdempotencyMap] = useState<Record<string, string>>({});

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [bagPulseKey, setBagPulseKey] = useState(0);
  const [lastRemovedCartItem, setLastRemovedCartItem] = useState<RemovedCartSnapshot | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idempotencyRef = useRef<Record<string, string>>({});

  useEffect(() => {
    idempotencyRef.current = idempotencyMap;
  }, [idempotencyMap]);

  // Hidratação inicial do localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (Array.isArray(parsed.products) && parsed.products.length > 0) {
          setProducts(parsed.products);
        }
        if (Array.isArray(parsed.cart)) setCart(parsed.cart);
        if (typeof parsed.cartNotes === 'string') setCartNotesState(parsed.cartNotes);
        if (Array.isArray(parsed.favorites)) setFavorites(parsed.favorites);
        if (parsed.customerSession !== undefined) setCustomerSession(parsed.customerSession);
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
        if (Array.isArray(parsed.reviews)) {
          setReviews(parsed.reviews.filter((r) => !r.isDemo));
        }
        if (Array.isArray(parsed.coupons)) setCoupons(parsed.coupons);
        if (parsed.storeSettings) {
          const nextAbout =
            parsed.storeSettings.aboutText &&
            !parsed.storeSettings.aboutText.includes('[CONFIRMAR]')
              ? parsed.storeSettings.aboutText
              : STORE_SETTINGS_DEFAULT.aboutText;
          setStoreSettings({
            ...STORE_SETTINGS_DEFAULT,
            ...parsed.storeSettings,
            aboutText: nextAbout,
          });
        }
        if (parsed.appliedCouponCode !== undefined) {
          setAppliedCouponCode(parsed.appliedCouponCode);
        }
        if (parsed.idempotencyMap && typeof parsed.idempotencyMap === 'object') {
          setIdempotencyMap(parsed.idempotencyMap);
          idempotencyRef.current = parsed.idempotencyMap;
        }
      } else {
        LEGACY_STORAGE_KEYS.forEach((legacyKey) => {
          window.localStorage.removeItem(legacyKey);
        });
      }
    } catch {
      // Mantém dados padrão se o localStorage estiver inválido ou indisponível
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persistência automática em localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      const snapshot: PersistedState = {
        products,
        cart,
        cartNotes,
        favorites,
        customerSession,
        orders,
        reviews,
        coupons,
        storeSettings,
        appliedCouponCode,
        idempotencyMap,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignora erro de cota ou modo privado restrito
    }
  }, [
    hydrated,
    products,
    cart,
    cartNotes,
    favorites,
    customerSession,
    orders,
    reviews,
    coupons,
    storeSettings,
    appliedCouponCode,
    idempotencyMap,
  ]);

  // Sincronização inicial da vitrine com Supabase quando configurado
  useEffect(() => {
    if (!hydrated || !supabaseEnabled) return;
    let active = true;
    (async () => {
      const [remoteProducts, remoteReviews, remoteSettings, remoteCoupons] =
        await Promise.all([
          fetchPublicProducts(),
          fetchApprovedReviews(),
          fetchPublicStoreSettings(),
          fetchActiveCoupons(),
        ]);
      if (!active) return;
      if (remoteProducts && remoteProducts.length > 0) {
        setProducts(remoteProducts);
      }
      if (remoteReviews) {
        setReviews(remoteReviews.filter((r) => !r.isDemo));
      }
      if (remoteSettings) {
        setStoreSettings((prev) => ({ ...prev, ...remoteSettings }));
      }
      if (remoteCoupons) {
        setCoupons(remoteCoupons);
      }

      try {
        const meRes = await fetch('/api/auth/customer/me', { cache: 'no-store' });
        if (meRes.ok) {
          const meJson = (await meRes.json()) as {
            customer?: CustomerSession | null;
            orders?: Order[];
          };
          if (!active) return;
          if (meJson.customer) {
            setCustomerSession(meJson.customer);
          }
          if (Array.isArray(meJson.orders) && meJson.orders.length > 0) {
            setOrders((prev) => {
              const map = new Map<string, Order>();
              for (const ord of meJson.orders!) map.set(ord.id, ord);
              for (const ord of prev) {
                if (!map.has(ord.id)) map.set(ord.id, ord);
              }
              return Array.from(map.values()).sort((a, b) =>
                b.createdAt.localeCompare(a.createdAt)
              );
            });
          }
        }
      } catch {
        // Ignora erro de sincronização opcional de sessão
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrated, supabaseEnabled]);

  const refreshAdminData = useCallback(async () => {
    if (!supabaseEnabled) return;
    const [remoteProducts, remoteOrders, remoteReviews, remoteSettings, remoteCoupons] =
      await Promise.all([
        fetchAdminProducts(),
        fetchAdminOrders(),
        fetchAdminReviews(),
        fetchAdminSettings(),
        fetchAdminCoupons(),
      ]);
    if (remoteProducts) setProducts(remoteProducts);
    if (remoteOrders) setOrders(remoteOrders);
    if (remoteReviews) setReviews(remoteReviews);
    if (remoteSettings) setStoreSettings(remoteSettings);
    if (remoteCoupons) setCoupons(remoteCoupons);
  }, [supabaseEnabled]);

  // Limpa timer de toast ao desmontar
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', action?: ToastAction) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      const next: ToastState = {
        id: makeId('toast'),
        message,
        type,
        action,
      };
      setToast(next);
      toastTimerRef.current = setTimeout(() => {
        setToast((current) => (current?.id === next.id ? null : current));
        toastTimerRef.current = null;
      }, action ? 5500 : 3500);
    },
    []
  );

  const getAvailableStock = useCallback((product: Product, variantId?: string | null): number => {
    if (variantId && product.variants.length > 0) {
      const variant = product.variants.find((v) => v.id === variantId);
      return variant ? Math.max(0, variant.stock) : 0;
    }
    return Math.max(0, product.stock);
  }, []);

  const getUnitPrice = useCallback((product: Product, variantId?: string | null): number => {
    if (variantId && product.variants.length > 0) {
      const variant = product.variants.find((v) => v.id === variantId);
      if (variant && typeof variant.priceOverride === 'number') {
        return variant.priceOverride;
      }
    }
    return getEffectivePrice(product).currentPrice;
  }, []);

  const getVariantLabel = useCallback((product: Product, variantId?: string | null): string | null => {
    if (!variantId || product.variants.length === 0) return null;
    return product.variants.find((v) => v.id === variantId)?.name ?? null;
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(() => {
    return cart.reduce((acc, item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return acc;
      return acc + getUnitPrice(product, item.variantId) * item.quantity;
    }, 0);
  }, [cart, products, getUnitPrice]);

  const appliedCoupon = useMemo(() => {
    if (!appliedCouponCode) return null;
    const found = coupons.find(
      (c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase() && c.isActive
    );
    if (!found) return null;
    if (cartSubtotal < found.minOrderValue) return null;
    return found;
  }, [appliedCouponCode, coupons, cartSubtotal]);

  const cartDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    return Number(((cartSubtotal * appliedCoupon.discountPercent) / 100).toFixed(2));
  }, [appliedCoupon, cartSubtotal]);

  const cartEstimatedTotal = useMemo(
    () => Math.max(0, Number((cartSubtotal - cartDiscount).toFixed(2))),
    [cartSubtotal, cartDiscount]
  );

  const addToCart = useCallback(
    (
      productId: string,
      variantId?: string | null,
      quantity = 1,
      options?: { openDrawer?: boolean; silent?: boolean }
    ): boolean => {
      const product = products.find((p) => p.id === productId);
      if (!product || !product.isActive) {
        showToast('Produto indisponível no momento.', 'warning');
        return false;
      }

      const resolvedVariantId =
        variantId ?? (product.variants.length === 1 ? product.variants[0].id : null);
      const maxStock = getAvailableStock(product, resolvedVariantId);

      if (maxStock <= 0) {
        showToast(`${product.name} está esgotado no momento.`, 'warning');
        return false;
      }

      const existing = cart.find((item) => sameCartLine(item, productId, resolvedVariantId));
      const nextQty = Math.min(maxStock, (existing?.quantity ?? 0) + Math.max(1, quantity));

      if (existing && nextQty === existing.quantity) {
        showToast(`Limite de estoque atingido (${maxStock} un.).`, 'warning');
        return false;
      }

      setCart((prev) => {
        const idx = prev.findIndex((item) => sameCartLine(item, productId, resolvedVariantId));
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], quantity: nextQty };
          return updated;
        }
        return [
          ...prev,
          { productId, variantId: resolvedVariantId, quantity: Math.min(maxStock, Math.max(1, quantity)) },
        ];
      });

      setBagPulseKey((k) => k + 1);
      if (options?.openDrawer !== false) {
        setCartDrawerOpen(true);
      }
      if (!options?.silent) {
        const variantLabel = getVariantLabel(product, resolvedVariantId);
        showToast(
          variantLabel
            ? `${product.name} (${variantLabel}) adicionado à sacola.`
            : `${product.name} adicionado à sacola.`,
          'success'
        );
      }
      return true;
    },
    [products, cart, getAvailableStock, getVariantLabel, showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, variantId: string | null | undefined, quantity: number) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;

      if (quantity <= 0) {
        setCart((prev) => prev.filter((item) => !sameCartLine(item, productId, variantId)));
        return;
      }

      const maxStock = getAvailableStock(product, variantId);
      const clamped = Math.min(maxStock, quantity);
      if (quantity > maxStock) {
        showToast(`Apenas ${maxStock} unidade(s) disponível(is).`, 'warning');
      }

      setCart((prev) =>
        prev.map((item) =>
          sameCartLine(item, productId, variantId) ? { ...item, quantity: clamped } : item
        )
      );
    },
    [products, getAvailableStock, showToast]
  );

  const undoRemoveFromCart = useCallback(() => {
    setLastRemovedCartItem((snapshot) => {
      if (!snapshot) return null;
      const product = products.find((p) => p.id === snapshot.item.productId);
      const maxStock = product
        ? getAvailableStock(product, snapshot.item.variantId)
        : snapshot.item.quantity;

      setCart((prev) => {
        const exists = prev.find((i) =>
          sameCartLine(i, snapshot.item.productId, snapshot.item.variantId)
        );
        if (exists) {
          return prev.map((i) =>
            sameCartLine(i, snapshot.item.productId, snapshot.item.variantId)
              ? { ...i, quantity: Math.min(maxStock, i.quantity + snapshot.item.quantity) }
              : i
          );
        }
        return [
          ...prev,
          { ...snapshot.item, quantity: Math.max(1, Math.min(maxStock, snapshot.item.quantity)) },
        ];
      });
      setBagPulseKey((k) => k + 1);
      return null;
    });
    dismissToast();
  }, [products, getAvailableStock, dismissToast]);

  const removeFromCart = useCallback(
    (productId: string, variantId?: string | null) => {
      const target = cart.find((item) => sameCartLine(item, productId, variantId));
      if (!target) return;

      const product = products.find((p) => p.id === productId);
      const productName = product?.name ?? 'Produto';
      const variantName = product ? getVariantLabel(product, variantId) : null;

      setCart((prev) => prev.filter((item) => !sameCartLine(item, productId, variantId)));
      setLastRemovedCartItem({ item: target, productName, variantName });

      showToast(`"${productName}" removido da sacola.`, 'info', {
        label: 'Desfazer',
        onClick: () => {
          setCart((prev) => {
            const exists = prev.find((i) =>
              sameCartLine(i, target.productId, target.variantId)
            );
            if (exists) return prev;
            return [...prev, target];
          });
          setLastRemovedCartItem(null);
          setBagPulseKey((k) => k + 1);
          dismissToast();
        },
      });
    },
    [cart, products, getVariantLabel, showToast, dismissToast]
  );

  const clearLastRemoved = useCallback(() => {
    setLastRemovedCartItem(null);
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCouponCode(null);
    setCartNotesState('');
  }, []);

  const setCartNotes = useCallback((notes: string) => {
    setCartNotesState(notes);
  }, []);

  const applyCoupon = useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        return { ok: false, message: 'Digite um código de cupom.' };
      }
      const coupon = coupons.find((c) => c.code.toUpperCase() === code && c.isActive);
      if (!coupon) {
        return { ok: false, message: 'Cupom inválido ou inativo.' };
      }
      if (cartSubtotal < coupon.minOrderValue) {
        return {
          ok: false,
          message: `Pedido mínimo de R$ ${coupon.minOrderValue.toFixed(2).replace('.', ',')} para usar ${coupon.code}.`,
        };
      }
      setAppliedCouponCode(coupon.code.toUpperCase());
      showToast(`Cupom ${coupon.code} (${coupon.discountPercent}% OFF) aplicado!`, 'success');
      return {
        ok: true,
        message: `Cupom ${coupon.code} aplicado (${coupon.discountPercent}% de desconto).`,
      };
    },
    [coupons, cartSubtotal, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode(null);
    showToast('Cupom removido.', 'info');
  }, [showToast]);

  const toggleFavorite = useCallback(
    (productId: string) => {
      setFavorites((prev) => {
        const exists = prev.includes(productId);
        const product = products.find((p) => p.id === productId);
        if (exists) {
          showToast(
            product ? `${product.name} removido dos favoritos.` : 'Removido dos favoritos.',
            'info'
          );
          return prev.filter((id) => id !== productId);
        }
        showToast(
          product ? `${product.name} salvo nos favoritos.` : 'Salvo nos favoritos.',
          'success'
        );
        return [...prev, productId];
      });
    },
    [products, showToast]
  );

  const isFavorite = useCallback(
    (productId: string) => favorites.includes(productId),
    [favorites]
  );

  const loginCustomer = useCallback(
    (session: CustomerSession) => {
      setCustomerSession(session);
      showToast(`Bem-vinda, ${session.fullName.split(' ')[0]}!`, 'success');
    },
    [showToast]
  );

  const updateCustomerSession = useCallback((partial: Partial<CustomerSession>) => {
    setCustomerSession((prev) => (prev ? { ...prev, ...partial } : prev));
  }, []);

  const logoutCustomer = useCallback(() => {
    void fetch('/api/auth/customer/logout', { method: 'POST' }).catch(() => {});
    setCustomerSession(null);
    showToast('Você saiu da sua conta.', 'info');
  }, [showToast]);

  // Sincroniza pedidos vinculados à cliente logo após login no Supabase
  useEffect(() => {
    if (!hydrated || !supabaseEnabled || !customerSession?.id) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/auth/customer/me', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const json = (await res.json()) as { orders?: Order[] };
        if (!active || !Array.isArray(json.orders) || json.orders.length === 0) return;
        setOrders((prev) => {
          const map = new Map<string, Order>();
          for (const ord of json.orders!) map.set(ord.id, ord);
          for (const ord of prev) {
            if (!map.has(ord.id)) map.set(ord.id, ord);
          }
          return Array.from(map.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );
        });
      } catch {
        // Ignora falha transitória de sincronização
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrated, supabaseEnabled, customerSession?.id]);

  const anonymizeAndDeleteCustomerData = useCallback((): {
    ordersAnonymized: number;
  } => {
    if (!customerSession) return { ordersAnonymized: 0 };
    const targetDigits = digitsOnly(customerSession.whatsapp);
    const targetName = normalizeText(customerSession.fullName);

    let ordersAnonymized = 0;
    setOrders((prev) =>
      prev.map((order) => {
        if (digitsOnly(order.customerWhatsapp) === targetDigits) {
          ordersAnonymized += 1;
          return {
            ...order,
            customerName: 'Conta excluída (LGPD)',
            customerWhatsapp: 'REMOVIDO',
            address: null,
            notes: undefined,
            whatsappConsent: false,
          };
        }
        return order;
      })
    );

    setReviews((prev) =>
      prev.map((rev) => {
        if (!rev.isDemo && normalizeText(rev.authorName) === targetName) {
          return {
            ...rev,
            authorName: 'Cliente LUMINÁ',
            photoUrl: null,
          };
        }
        return rev;
      })
    );

    try {
      const raw = window.localStorage.getItem('lumina_club_members');
      if (raw) {
        const list = JSON.parse(raw) as Array<{ whatsapp?: string }>;
        const filtered = list.filter(
          (entry) => digitsOnly(entry.whatsapp ?? '') !== targetDigits
        );
        window.localStorage.setItem(
          'lumina_club_members',
          JSON.stringify(filtered)
        );
      }
    } catch {
      // ignore storage errors
    }

    setFavorites([]);
    setCartNotesState('');
    setCustomerSession(null);
    showToast(
      'Conta excluída e dados pessoais anonimizados conforme a LGPD.',
      'success'
    );
    return { ordersAnonymized };
  }, [customerSession, showToast]);

  const createOrder = useCallback(
    (
      input: CreateOrderInput,
      idempotencyKey: string,
      serverOverride?: { id: string; code: string; estimatedTotal?: number }
    ): CreateOrderResult | null => {
      const normalizedKey = idempotencyKey.trim();
      if (normalizedKey) {
        const existingOrderId = idempotencyRef.current[normalizedKey];
        if (existingOrderId) {
          const existingOrder = orders.find((o) => o.id === existingOrderId);
          if (existingOrder) {
            return { order: existingOrder, duplicate: true };
          }
        }
      }

      if (cart.length === 0) {
        showToast('Sua sacola está vazia.', 'warning');
        return null;
      }

      const items: OrderItemSnapshot[] = [];
      for (const line of cart) {
        const product = products.find((p) => p.id === line.productId);
        if (!product) continue;
        const unitPrice = getUnitPrice(product, line.variantId);
        const variantName = getVariantLabel(product, line.variantId);
        items.push({
          productId: product.id,
          variantId: line.variantId ?? null,
          productName: product.name,
          variantName,
          imageUrl: product.imageOriginal || product.imageCutout,
          unitPrice,
          quantity: line.quantity,
          lineTotal: Number((unitPrice * line.quantity).toFixed(2)),
        });
      }

      if (items.length === 0) {
        showToast('Não foi possível montar os itens do pedido.', 'error');
        return null;
      }

      const subtotal = Number(items.reduce((acc, i) => acc + i.lineTotal, 0).toFixed(2));
      const coupon = appliedCoupon;
      const discountAmount = coupon
        ? Number(((subtotal * coupon.discountPercent) / 100).toFixed(2))
        : 0;
      const qualifiesFreeDelivery =
        input.deliveryType === 'retirada' ||
        (storeSettings.freeDeliveryThreshold !== null &&
          subtotal >= storeSettings.freeDeliveryThreshold);
      const deliveryFee =
        qualifiesFreeDelivery || storeSettings.deliveryFee === null
          ? 0
          : storeSettings.deliveryFee;
      const estimatedTotal = Math.max(
        0,
        Number((subtotal - discountAmount + deliveryFee).toFixed(2))
      );

      const newOrder: Order = {
        id: serverOverride?.id ?? makeId('ord'),
        code: serverOverride?.code ?? generateOrderCode(),
        customerName: input.customerName.trim(),
        customerWhatsapp: input.customerWhatsapp.trim(),
        whatsappConsent: input.whatsappConsent,
        deliveryType: input.deliveryType,
        address: input.deliveryType === 'entrega' ? input.address ?? null : null,
        paymentPreference: input.paymentPreference,
        couponCode: coupon?.code ?? null,
        subtotal,
        discountAmount,
        deliveryFee,
        estimatedTotal:
          typeof serverOverride?.estimatedTotal === 'number'
            ? serverOverride.estimatedTotal
            : estimatedTotal,
        notes: input.notes?.trim() || undefined,
        status: 'novo',
        items,
        createdAt: new Date().toISOString(),
      };

      setOrders((prev) => [newOrder, ...prev]);
      if (normalizedKey) {
        setIdempotencyMap((prev) => {
          const next = { ...prev, [normalizedKey]: newOrder.id };
          idempotencyRef.current = next;
          return next;
        });
      }
      setCart([]);
      setAppliedCouponCode(null);
      setCartNotesState('');
      setCartDrawerOpen(false);
      showToast(`Pedido ${newOrder.code} enviado com sucesso!`, 'success');
      return { order: newOrder, duplicate: false };
    },
    [cart, products, orders, appliedCoupon, storeSettings, getUnitPrice, getVariantLabel, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? { ...order, status } : order))
      );
      if (supabaseEnabled) {
        void updateAdminOrderStatusRemote(orderId, status);
      }
      showToast('Status do pedido atualizado.', 'success');
    },
    [supabaseEnabled, showToast]
  );

  // Admin: Products
  const addProduct = useCallback(
    (data: Omit<Product, 'id' | 'slug'> & { id?: string; slug?: string }): Product => {
      const next: Product = {
        ...data,
        id: data.id ?? makeId('prod'),
        slug: data.slug ?? slugify(data.name),
      };
      setProducts((prev) => [next, ...prev]);
      if (supabaseEnabled) {
        const tempId = next.id;
        void createAdminProductRemote(next).then((saved) => {
          if (saved) {
            setProducts((prev) =>
              prev.map((item) => (item.id === tempId ? saved : item))
            );
          }
        });
      }
      showToast(`Produto "${next.name}" criado.`, 'success');
      return next;
    },
    [supabaseEnabled, showToast]
  );

  const updateProduct = useCallback(
    (productId: string, partial: Partial<Product>) => {
      setProducts((prev) =>
        prev.map((product) => (product.id === productId ? { ...product, ...partial } : product))
      );
      if (supabaseEnabled) {
        void updateAdminProductRemote(productId, partial);
      }
      showToast('Produto atualizado.', 'success');
    },
    [supabaseEnabled, showToast]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      setFavorites((prev) => prev.filter((id) => id !== productId));
      if (supabaseEnabled) {
        void deleteAdminProductRemote(productId);
      }
      showToast('Produto removido do catálogo.', 'info');
    },
    [supabaseEnabled, showToast]
  );

  const duplicateProduct = useCallback(
    (productId: string): Product | null => {
      const original = products.find((p) => p.id === productId);
      if (!original) return null;
      const copy: Product = {
        ...original,
        id: makeId('prod'),
        slug: `${original.slug}-copia-${Date.now().toString(36).slice(-4)}`,
        name: `${original.name} (Cópia)`,
        isFeaturedHero: false,
      };
      setProducts((prev) => [copy, ...prev]);
      showToast(`Produto duplicado: "${copy.name}".`, 'success');
      return copy;
    },
    [products, showToast]
  );

  const adjustStock = useCallback(
    (productId: string, variantId: string | null | undefined, nextStock: number) => {
      const safeStock = Math.max(0, Math.floor(nextStock));
      setProducts((prev) =>
        prev.map((product) => {
          if (product.id !== productId) return product;
          if (variantId && product.variants.length > 0) {
            const variants = product.variants.map((v) =>
              v.id === variantId ? { ...v, stock: safeStock } : v
            );
            const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
            return { ...product, variants, stock: totalStock };
          }
          return { ...product, stock: safeStock };
        })
      );
      if (supabaseEnabled) {
        const current = products.find((p) => p.id === productId);
        if (current) {
          if (variantId && current.variants.length > 0) {
            const variants = current.variants.map((v) =>
              v.id === variantId ? { ...v, stock: safeStock } : v
            );
            void updateAdminProductRemote(productId, {
              variants,
              stock: variants.reduce((sum, v) => sum + v.stock, 0),
            });
          } else {
            void updateAdminProductRemote(productId, { stock: safeStock });
          }
        }
      }
      showToast('Estoque atualizado.', 'success');
    },
    [products, supabaseEnabled, showToast]
  );

  const applyPromotions = useCallback(
    async (
      updates: Array<{ productId: string; promoPrice: number; promoLabel: string | null }>,
      apiPayload?: {
        productIds: string[];
        mode: 'percent' | 'fixed';
        value: number;
        promoLabel: string;
      }
    ): Promise<{ ok: boolean; message?: string }> => {
      if (updates.length === 0) {
        return { ok: false, message: 'Selecione ao menos 1 produto.' };
      }

      if (supabaseEnabled && apiPayload) {
        try {
          const res = await fetch('/api/admin/promotions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(apiPayload),
          });
          if (!res.ok) {
            const data = (await res.json().catch(() => ({}))) as { error?: string };
            const msg = data.error || 'Não foi possível aplicar a promoção.';
            showToast(msg, 'error');
            return { ok: false, message: msg };
          }
        } catch {
          const msg = 'Falha de conexão ao salvar promoção.';
          showToast(msg, 'error');
          return { ok: false, message: msg };
        }
      }

      const map = new Map(updates.map((u) => [u.productId, u]));
      setProducts((prev) =>
        prev.map((product) => {
          const match = map.get(product.id);
          if (!match) return product;
          if (match.promoPrice <= 0 || match.promoPrice >= product.price) {
            return product;
          }
          return {
            ...product,
            promoActive: true,
            promoPrice: Number(match.promoPrice.toFixed(2)),
            promoLabel: match.promoLabel?.trim() || 'Oferta',
          };
        })
      );

      showToast(
        updates.length === 1
          ? 'Promoção ativada com sucesso!'
          : `Promoção ativada em ${updates.length} produtos!`,
        'success'
      );
      return { ok: true };
    },
    [supabaseEnabled, showToast]
  );

  const endPromotions = useCallback(
    async (productIds: string[]): Promise<{ ok: boolean; message?: string }> => {
      if (productIds.length === 0) return { ok: false };

      if (supabaseEnabled) {
        try {
          const res = await fetch('/api/admin/promotions', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productIds }),
          });
          if (!res.ok) {
            const data = (await res.json().catch(() => ({}))) as { error?: string };
            const msg = data.error || 'Não foi possível encerrar a promoção.';
            showToast(msg, 'error');
            return { ok: false, message: msg };
          }
        } catch {
          const msg = 'Falha de conexão ao encerrar promoção.';
          showToast(msg, 'error');
          return { ok: false, message: msg };
        }
      }

      const idSet = new Set(productIds);
      setProducts((prev) =>
        prev.map((product) =>
          idSet.has(product.id)
            ? {
                ...product,
                promoActive: false,
                promoPrice: null,
                promoLabel: null,
              }
            : product
        )
      );

      showToast(
        productIds.length === 1
          ? 'Promoção encerrada. Preço original restaurado!'
          : `${productIds.length} promoções encerradas!`,
        'info'
      );
      return { ok: true };
    },
    [supabaseEnabled, showToast]
  );

  // Reviews
  const addReview = useCallback(
    (input: Omit<Review, 'id' | 'createdAt' | 'status'> & { status?: ReviewStatus }): Review => {
      const next: Review = {
        ...input,
        id: makeId('rev'),
        status: input.status ?? 'pendente',
        createdAt: new Date().toISOString(),
      };
      setReviews((prev) => [next, ...prev]);
      if (supabaseEnabled) {
        const tempId = next.id;
        void submitReviewRemote({
          productId: next.productId ?? null,
          authorName: next.authorName,
          rating: next.rating,
          title: next.title,
          comment: next.comment,
          isVerifiedPurchase: next.isVerifiedPurchase,
        }).then((saved) => {
          if (saved) {
            setReviews((prev) =>
              prev.map((r) => (r.id === tempId ? saved : r))
            );
          }
        });
      }
      showToast('Avaliação enviada para moderação.', 'success');
      return next;
    },
    [supabaseEnabled, showToast]
  );

  const updateReviewStatus = useCallback(
    (reviewId: string, status: ReviewStatus) => {
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, status } : r))
      );
      if (supabaseEnabled) {
        void updateAdminReviewStatusRemote(reviewId, status);
      }
      showToast(`Avaliação marcada como ${status}.`, 'success');
    },
    [supabaseEnabled, showToast]
  );

  const replyToReview = useCallback(
    (reviewId: string, reply: string) => {
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, storeReply: reply.trim() || null } : r))
      );
      if (supabaseEnabled) {
        void replyAdminReviewRemote(reviewId, reply);
      }
      showToast('Resposta da loja salva.', 'success');
    },
    [supabaseEnabled, showToast]
  );

  const deleteReview = useCallback(
    (reviewId: string) => {
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      if (supabaseEnabled) {
        void deleteAdminReviewRemote(reviewId);
      }
      showToast('Avaliação removida.', 'info');
    },
    [supabaseEnabled, showToast]
  );

  // Coupons
  const upsertCoupon = useCallback(
    (coupon: Coupon) => {
      const normalizedCode = coupon.code.trim().toUpperCase();
      if (!normalizedCode) return;
      setCoupons((prev) => {
        const exists = prev.some((c) => c.code.toUpperCase() === normalizedCode);
        if (exists) {
          return prev.map((c) =>
            c.code.toUpperCase() === normalizedCode ? { ...coupon, code: normalizedCode } : c
          );
        }
        return [...prev, { ...coupon, code: normalizedCode }];
      });
      if (supabaseEnabled) {
        void upsertAdminCouponRemote({ ...coupon, code: normalizedCode });
      }
      showToast(`Cupom ${normalizedCode} salvo.`, 'success');
    },
    [supabaseEnabled, showToast]
  );

  const toggleCoupon = useCallback(
    (code: string) => {
      const normalized = code.toUpperCase();
      const target = coupons.find((c) => c.code.toUpperCase() === normalized);
      const nextActive = target ? !target.isActive : false;
      setCoupons((prev) =>
        prev.map((c) => (c.code.toUpperCase() === normalized ? { ...c, isActive: !c.isActive } : c))
      );
      if (supabaseEnabled && target) {
        void toggleAdminCouponRemote(normalized, nextActive);
      }
      showToast('Status do cupom alterado.', 'info');
    },
    [coupons, supabaseEnabled, showToast]
  );

  const deleteCoupon = useCallback(
    (code: string) => {
      const normalized = code.toUpperCase();
      setCoupons((prev) => prev.filter((c) => c.code.toUpperCase() !== normalized));
      setAppliedCouponCode((curr) => (curr?.toUpperCase() === normalized ? null : curr));
      if (supabaseEnabled) {
        void deleteAdminCouponRemote(normalized);
      }
      showToast(`Cupom ${normalized} removido.`, 'info');
    },
    [supabaseEnabled, showToast]
  );

  // Store Settings
  const updateStoreSettings = useCallback(
    (partial: Partial<StoreSettings>) => {
      setStoreSettings((prev) => ({ ...prev, ...partial }));
      if (supabaseEnabled) {
        void saveAdminSettingsRemote(partial);
      }
      showToast('Configurações da loja atualizadas.', 'success');
    },
    [supabaseEnabled, showToast]
  );

  const resetDemoData = useCallback(() => {
    setProducts(DEMO_PRODUCTS);
    setCart([]);
    setCartNotesState('');
    setFavorites([]);
    setCustomerSession(null);
    setOrders([]);
    setReviews(DEMO_REVIEWS);
    setCoupons(DEMO_COUPONS);
    setStoreSettings(STORE_SETTINGS_DEFAULT);
    setAppliedCouponCode(null);
    setIdempotencyMap({});
    idempotencyRef.current = {};
    setLastRemovedCartItem(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      LEGACY_STORAGE_KEYS.forEach((legacyKey) => {
        window.localStorage.removeItem(legacyKey);
      });
    } catch {
      // ignore
    }
    showToast('Dados demonstrativos restaurados.', 'success');
  }, [showToast]);

  const value = useMemo<LuminaStoreContextValue>(
    () => ({
      hydrated,
      supabaseEnabled,
      refreshAdminData,
      products,
      cart,
      cartNotes,
      favorites,
      customerSession,
      orders,
      reviews,
      coupons,
      storeSettings,
      cartDrawerOpen,
      appliedCouponCode,
      appliedCoupon,
      toast,
      bagPulseKey,
      lastRemovedCartItem,
      cartCount,
      cartSubtotal,
      cartDiscount,
      cartEstimatedTotal,
      getAvailableStock,
      getUnitPrice,
      getVariantLabel,
      setCartDrawerOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      undoRemoveFromCart,
      clearLastRemoved,
      clearCart,
      setCartNotes,
      applyCoupon,
      removeCoupon,
      toggleFavorite,
      isFavorite,
      loginCustomer,
      updateCustomerSession,
      logoutCustomer,
      anonymizeAndDeleteCustomerData,
      createOrder,
      updateOrderStatus,
      addProduct,
      updateProduct,
      deleteProduct,
      duplicateProduct,
      adjustStock,
      applyPromotions,
      endPromotions,
      addReview,
      updateReviewStatus,
      replyToReview,
      deleteReview,
      upsertCoupon,
      toggleCoupon,
      deleteCoupon,
      updateStoreSettings,
      resetDemoData,
      showToast,
      dismissToast,
    }),
    [
      hydrated,
      supabaseEnabled,
      refreshAdminData,
      products,
      cart,
      cartNotes,
      favorites,
      customerSession,
      orders,
      reviews,
      coupons,
      storeSettings,
      cartDrawerOpen,
      appliedCouponCode,
      appliedCoupon,
      toast,
      bagPulseKey,
      lastRemovedCartItem,
      cartCount,
      cartSubtotal,
      cartDiscount,
      cartEstimatedTotal,
      getAvailableStock,
      getUnitPrice,
      getVariantLabel,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      undoRemoveFromCart,
      clearLastRemoved,
      clearCart,
      setCartNotes,
      applyCoupon,
      removeCoupon,
      toggleFavorite,
      isFavorite,
      loginCustomer,
      updateCustomerSession,
      logoutCustomer,
      anonymizeAndDeleteCustomerData,
      createOrder,
      updateOrderStatus,
      addProduct,
      updateProduct,
      deleteProduct,
      duplicateProduct,
      adjustStock,
      applyPromotions,
      endPromotions,
      addReview,
      updateReviewStatus,
      replyToReview,
      deleteReview,
      upsertCoupon,
      toggleCoupon,
      deleteCoupon,
      updateStoreSettings,
      resetDemoData,
      showToast,
      dismissToast,
    ]
  );

  return (
    <LuminaStoreContext.Provider value={value}>
      {children}
    </LuminaStoreContext.Provider>
  );
}

export function useLuminaStore(): LuminaStoreContextValue {
  const ctx = useContext(LuminaStoreContext);
  if (!ctx) {
    throw new Error('useLuminaStore deve ser usado dentro de LuminaStoreProvider.');
  }
  return ctx;
}
