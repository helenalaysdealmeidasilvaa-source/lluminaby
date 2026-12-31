'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Heart, ShoppingBag, Star, X } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { flyToBag } from '@/lib/flyToBag';
import { cn, formatBRL } from '@/lib/format';
import { getEffectivePrice } from '@/lib/pricing';
import { Product } from '@/types/lumina';

interface ProductCardProps {
  product: Product;
  className?: string;
}

export function ProductCard({ product, className }: ProductCardProps) {
  const {
    reviews,
    storeSettings,
    addToCart,
    toggleFavorite,
    isFavorite,
    hydrated,
  } = useLuminaStore();

  const [popCount, setPopCount] = useState(0);
  const [variantPickerOpen, setVariantPickerOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.variants[0]?.id ?? null
  );
  const imgContainerRef = useRef<HTMLDivElement>(null);

  const fav = hydrated && isFavorite(product.id);
  const outOfStock = product.stock <= 0;
  const pricing = getEffectivePrice(product);
  const hasPromo = pricing.isOnSale;
  const lowStock = !outOfStock && product.stock <= product.lowStockThreshold;
  const hasMultipleVariants = product.variants.length > 1;

  const badgeInfo = useMemo(() => {
    if (outOfStock) {
      return {
        label: 'Esgotado',
        cls: 'bg-danger/90 text-pearl border-transparent',
      };
    }
    if (lowStock) {
      return {
        label: 'Últimas unidades',
        cls: 'bg-warning/95 text-pearl border-transparent',
      };
    }
    if (hasPromo) {
      return {
        label: `-${pricing.discountPercent}%`,
        cls: 'bg-rose-500 text-pearl border-transparent whitespace-nowrap tabular-nums shrink-0',
      };
    }
    if (product.badge && product.badge !== 'Promoção') {
      return {
        label: product.badge,
        cls: 'bg-pearl/95 text-rose-gold lumina-border-rose-soft',
      };
    }
    return null;
  }, [outOfStock, lowStock, hasPromo, pricing.discountPercent, product.badge]);

  const ratingStats = useMemo(() => {
    const approved = reviews.filter(
      (r) => r.productId === product.id && r.status === 'aprovada'
    );
    if (approved.length === 0) return null;
    const avg =
      approved.reduce((sum, r) => sum + r.rating, 0) / approved.length;
    return { avg, count: approved.length };
  }, [reviews, product.id]);

  const pixPrice =
    storeSettings.pixDiscountPercent > 0
      ? pricing.currentPrice * (1 - storeSettings.pixDiscountPercent / 100)
      : null;

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(product.id);
    setPopCount((c) => c + 1);
  };

  const dispatchAdd = (variantId: string | null) => {
    const sourceEl = imgContainerRef.current;
    flyToBag({
      sourceEl,
      imageSrc: product.imageCutout || product.imageOriginal,
      imageAlt: product.name,
      onLand: () => {
        addToCart(product.id, variantId, 1, { openDrawer: false });
      },
    });
  };

  const handleQuickAddClick = () => {
    if (outOfStock) return;
    if (hasMultipleVariants) {
      const firstInStock =
        product.variants.find((v) => v.stock > 0)?.id ??
        product.variants[0]?.id ??
        null;
      setSelectedVariantId(firstInStock);
      setVariantPickerOpen(true);
      return;
    }
    const singleVariantId = product.variants[0]?.id ?? null;
    dispatchAdd(singleVariantId);
  };

  const handleConfirmVariant = () => {
    if (!selectedVariantId) return;
    const variant = product.variants.find((v) => v.id === selectedVariantId);
    if (!variant || variant.stock <= 0) return;
    setVariantPickerOpen(false);
    dispatchAdd(variant.id);
  };

  const showCutoutOnHover =
    Boolean(product.imageCutout) &&
    Boolean(product.imageOriginal) &&
    product.imageCutout !== product.imageOriginal;

  return (
    <article
      className={cn(
        'lumina-card group relative flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-rose-gold/45 hover:shadow-[0_22px_48px_-14px_rgba(183,110,88,0.22)]',
        outOfStock && 'opacity-90',
        className
      )}
    >
      {/* Imagem */}
      <div
        ref={imgContainerRef}
        className="relative aspect-[4/5] w-full overflow-hidden bg-blush-100"
      >
        <Link
          href={`/produto/${product.slug}`}
          className="block h-full w-full"
          aria-label={`Ver detalhes de ${product.name}`}
        >
          <img
            src={product.imageOriginal || product.imageCutout}
            alt={product.name}
            loading="lazy"
            className={cn(
              'h-full w-full object-cover transition-all duration-500',
              outOfStock && 'grayscale-[35%] opacity-75',
              showCutoutOnHover
                ? 'group-hover:scale-105 group-hover:opacity-0'
                : 'group-hover:scale-105'
            )}
          />
          {showCutoutOnHover && (
            <img
              src={product.imageCutout}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className={cn(
                'pointer-events-none absolute inset-0 h-full w-full object-contain p-4 opacity-0 transition-all duration-500 scale-95 group-hover:scale-105 group-hover:opacity-100',
                outOfStock && 'grayscale-[35%]'
              )}
            />
          )}
        </Link>

        {/* Selo superior esquerdo */}
        {badgeInfo && (
          <span
            className={cn(
              'pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider',
              badgeInfo.cls
            )}
          >
            {badgeInfo.label}
          </span>
        )}

        {/* Favoritar */}
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={
            fav
              ? `Remover ${product.name} dos favoritos`
              : `Favoritar ${product.name}`
          }
          className="absolute right-2.5 top-2.5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-pearl/92 text-ink shadow-sm transition-transform duration-200 hover:scale-105 hover:bg-pearl cursor-pointer"
        >
          <Heart
            key={popCount}
            className={cn(
              'h-4 w-4 transition-colors duration-200',
              popCount > 0 && 'animate-heart-pop',
              fav ? 'fill-rose-500 text-rose-500' : 'text-ink-soft'
            )}
            aria-hidden="true"
          />
        </button>

        {/* Overlay mini-seletor de variação */}
        {variantPickerOpen && hasMultipleVariants && (
          <div className="animate-lumina-fade-up absolute inset-x-0 bottom-0 z-20 rounded-t-[20px] border-t border-rose-gold/20 bg-pearl/97 p-3 backdrop-blur-md shadow-lg">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-plum">
                Escolha o tom
              </span>
              <button
                type="button"
                onClick={() => setVariantPickerOpen(false)}
                aria-label="Fechar seletor de tom"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-blush-50 text-ink-soft hover:bg-blush-200 hover:text-ink cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {product.variants.map((variant) => {
                const active = selectedVariantId === variant.id;
                const unavailable = variant.stock <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={unavailable}
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                      active
                        ? 'border-plum bg-plum text-pearl'
                        : 'border-rose-gold/25 bg-blush-50 text-ink hover:border-rose-500'
                    )}
                  >
                    {variant.colorHex && (
                      <span
                        className="h-3 w-3 rounded-full border border-pearl/60 shrink-0"
                        style={{ backgroundColor: variant.colorHex }}
                        aria-hidden="true"
                      />
                    )}
                    <span>{variant.name}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleConfirmVariant}
              disabled={
                !selectedVariantId ||
                (product.variants.find((v) => v.id === selectedVariantId)
                  ?.stock ?? 0) <= 0
              }
              className="mt-2.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-rose-500 px-3 text-[11px] font-extrabold uppercase tracking-wider text-pearl transition-colors hover:bg-plum disabled:opacity-45 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Adicionar tom
            </button>
          </div>
        )}
      </div>

      {/* Corpo */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-rose-gold truncate">
          {product.brand}
        </p>
        <Link
          href={`/produto/${product.slug}`}
          className="mt-1 line-clamp-2 text-[13px] sm:text-sm font-semibold leading-snug text-ink transition-colors hover:text-rose-500"
        >
          {product.name}
        </Link>
        <p className="mt-1 text-[11px] text-ink-soft">
          {product.category}
          {hasMultipleVariants ? ` · ${product.variants.length} tons` : ''}
        </p>

        {/* Média de estrelas apenas se houver avaliações aprovadas */}
        {ratingStats && (
          <div className="mt-1.5 flex items-center gap-1">
            <Star
              className="h-3.5 w-3.5 fill-gold-light text-rose-gold"
              aria-hidden="true"
            />
            <span className="text-[11px] font-extrabold text-ink">
              {ratingStats.avg.toFixed(1).replace('.', ',')}
            </span>
            <span className="text-[11px] text-ink-soft">
              ({ratingStats.count})
            </span>
          </div>
        )}

        {/* Preço e botão rápido */}
        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="min-h-[15px] flex items-center gap-1.5">
              {hasPromo && (
                <span className="text-[11px] font-semibold text-ink-soft/75 line-through leading-tight whitespace-nowrap tabular-nums shrink-0">
                  {formatBRL(pricing.originalPrice)}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <p className="text-[15px] sm:text-base font-extrabold leading-tight text-plum whitespace-nowrap tabular-nums shrink-0">
                {formatBRL(pricing.currentPrice)}
              </p>
              {hasPromo && pricing.promoLabel && (
                <span className="hidden sm:inline-block rounded-full bg-rose-500/12 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-rose-500 whitespace-nowrap shrink-0">
                  {pricing.promoLabel}
                </span>
              )}
            </div>
            {pixPrice !== null && (
              <p className="mt-0.5 text-[10px] font-bold text-success leading-tight whitespace-nowrap tabular-nums">
                {formatBRL(pixPrice)} no Pix
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleQuickAddClick}
            aria-label={
              outOfStock
                ? `${product.name} esgotado`
                : hasMultipleVariants
                  ? `Escolher tom e adicionar ${product.name}`
                  : `Adicionar ${product.name} à sacola`
            }
            className={cn(
              'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 sm:px-3.5 text-xs font-bold transition-all duration-300 cursor-pointer',
              outOfStock
                ? 'bg-blush-100 text-danger/80 cursor-not-allowed'
                : 'bg-blush-100 text-ink hover:bg-plum hover:text-pearl'
            )}
          >
            {!outOfStock && (
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className={outOfStock ? 'inline' : 'hidden sm:inline'}>
              {outOfStock ? 'Esgotado' : 'Adicionar'}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
