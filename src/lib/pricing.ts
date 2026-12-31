import { Product } from '@/types/lumina';

export interface EffectivePrice {
  originalPrice: number;
  currentPrice: number;
  isOnSale: boolean;
  discountPercent: number;
  promoLabel: string | null;
}

/**
 * Fonte única de verdade para cálculo de preço promocional e normal.
 */
export function getEffectivePrice(product: Product): EffectivePrice {
  const originalPrice = Number.isFinite(Number(product.price))
    ? Math.max(0, Number(product.price))
    : 0;

  const rawPromo =
    typeof product.promoPrice === 'number' && Number.isFinite(product.promoPrice)
      ? product.promoPrice
      : null;

  const isOnSale =
    Boolean(product.promoActive) &&
    rawPromo !== null &&
    rawPromo > 0 &&
    rawPromo < originalPrice;

  const currentPrice = isOnSale ? Number(rawPromo!.toFixed(2)) : originalPrice;

  const discountPercent = isOnSale
    ? Math.max(1, Math.round(((originalPrice - currentPrice) / originalPrice) * 100))
    : 0;

  const promoLabel = isOnSale
    ? product.promoLabel?.trim() || 'Oferta'
    : null;

  return {
    originalPrice,
    currentPrice,
    isOnSale,
    discountPercent,
    promoLabel,
  };
}

export function calculatePromoPriceFromPercent(
  price: number,
  percent: number
): number {
  const safePrice = Math.max(0, Number(price) || 0);
  const safePercent = Math.max(0, Math.min(99, Number(percent) || 0));
  return Number((safePrice * (1 - safePercent / 100)).toFixed(2));
}
