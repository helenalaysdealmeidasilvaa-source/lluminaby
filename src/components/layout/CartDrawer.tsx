'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { formatBRL } from '@/lib/format';
import { getEffectivePrice } from '@/lib/pricing';

export function CartDrawer() {
  const {
    hydrated,
    products,
    cart,
    cartCount,
    cartSubtotal,
    cartDiscount,
    cartEstimatedTotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    updateCartQuantity,
    removeFromCart,
    lastRemovedCartItem,
    undoRemoveFromCart,
    clearLastRemoved,
    getAvailableStock,
    getUnitPrice,
    getVariantLabel,
    storeSettings,
  } = useLuminaStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponMessage, setCouponMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Fecha com Escape e bloqueia scroll do body enquanto aberta
  useEffect(() => {
    if (!cartDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [cartDrawerOpen, setCartDrawerOpen]);

  if (!cartDrawerOpen) return null;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const result = applyCoupon(couponInput);
    setCouponMessage({ ok: result.ok, text: result.message });
    if (result.ok) setCouponInput('');
  };

  const freeDeliveryThreshold = storeSettings.freeDeliveryThreshold;
  const remainingForFreeDelivery =
    freeDeliveryThreshold !== null
      ? Math.max(0, freeDeliveryThreshold - cartSubtotal)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Sacola de compras"
    >
      {/* Overlay */}
      <div
        className="animate-overlay-in absolute inset-0 bg-plum/35 backdrop-blur-[2px]"
        onClick={() => setCartDrawerOpen(false)}
      />

      {/* Gaveta */}
      <aside className="animate-drawer-in relative flex h-full w-full max-w-[430px] flex-col bg-pearl lumina-shadow-lg">
        {/* Topo */}
        <div className="flex items-center justify-between border-b border-rose-gold/15 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-blush-100 text-rose-500">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-2xl font-semibold leading-none text-ink">
                Sua Sacola
              </h2>
              <p className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">
                {hydrated ? `${cartCount} ${cartCount === 1 ? 'item' : 'itens'}` : '...'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Fechar sacola"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush-50 text-ink transition-colors hover:bg-blush-200 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Barra de benefício de entrega grátis somente se configurada pela loja */}
        {freeDeliveryThreshold !== null && cart.length > 0 && (
          <div className="border-b border-rose-gold/12 bg-blush-50 px-5 py-3">
            <p className="text-xs font-medium text-ink">
              {remainingForFreeDelivery === 0 ? (
                <span className="font-bold text-success">
                  Você ganhou entrega grátis!
                </span>
              ) : (
                <>
                  Faltam{' '}
                  <strong className="font-extrabold text-plum">
                    {formatBRL(remainingForFreeDelivery ?? 0)}
                  </strong>{' '}
                  para entrega grátis.
                </>
              )}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-blush-200">
              <div
                className="h-full rounded-full bg-rose-500 transition-all duration-300"
                style={{
                  width: `${Math.min(100, (cartSubtotal / freeDeliveryThreshold) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Banner de Desfazer remoção */}
        {lastRemovedCartItem && (
          <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-2xl bg-blush-100 px-3.5 py-2.5 text-xs text-ink lumina-border-rose-soft">
            <span className="truncate">
              Removido: <strong>{lastRemovedCartItem.productName}</strong>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={undoRemoveFromCart}
                className="inline-flex items-center gap-1 rounded-full bg-pearl px-2.5 py-1 text-[11px] font-bold text-rose-500 hover:bg-blush-50 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Desfazer
              </button>
              <button
                type="button"
                onClick={clearLastRemoved}
                aria-label="Dispensar aviso"
                className="p-1 text-ink-soft hover:text-ink cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Lista de itens */}
        <div className="flex-1 overflow-y-auto lumina-scroll px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-10">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blush-100 text-rose-gold mb-4">
                <ShoppingBag className="h-8 w-8" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-2xl font-semibold text-ink">
                Sua sacola está vazia
              </h3>
              <p className="mt-2 max-w-[260px] text-sm text-ink-soft">
                Explore nossos produtinhos de beleza, skincare e acessórios para montar seu pedido.
              </p>
              <Link
                href="/catalogo"
                onClick={() => setCartDrawerOpen(false)}
                className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-plum px-7 text-xs font-bold uppercase tracking-wider text-pearl transition-colors hover:bg-ink"
              >
                Explorar catálogo
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {cart.map((line) => {
                const product = products.find((p) => p.id === line.productId);
                if (!product) return null;
                const unitPrice = getUnitPrice(product, line.variantId);
                const maxStock = getAvailableStock(product, line.variantId);
                const variantLabel = getVariantLabel(product, line.variantId);
                const atLimit = line.quantity >= maxStock;

                return (
                  <li
                    key={`${line.productId}-${line.variantId ?? 'base'}`}
                    className="flex gap-3.5 rounded-[20px] bg-blush-50/70 p-3 lumina-border-rose-soft"
                  >
                    <Link
                      href={`/produto/${product.slug}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-blush-200/70"
                    >
                      <img
                        src={product.imageOriginal}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-gold">
                              {product.brand}
                            </p>
                            <Link
                              href={`/produto/${product.slug}`}
                              onClick={() => setCartDrawerOpen(false)}
                              className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink hover:text-rose-500"
                            >
                              {product.name}
                            </Link>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(line.productId, line.variantId)}
                            aria-label={`Remover ${product.name}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-blush-200 hover:text-danger cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        {variantLabel && (
                          <span className="mt-1 inline-flex items-center rounded-full bg-pearl px-2 py-0.5 text-[10px] font-bold text-ink-soft lumina-border-rose-soft">
                            Tom: {variantLabel}
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-full bg-pearl p-0.5 lumina-border-rose-soft">
                          <button
                            type="button"
                            onClick={() => {
                              if (line.quantity <= 1) {
                                removeFromCart(line.productId, line.variantId);
                              } else {
                                updateCartQuantity(
                                  line.productId,
                                  line.variantId,
                                  line.quantity - 1
                                );
                              }
                            }}
                            aria-label="Diminuir quantidade"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors hover:bg-blush-100 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-[26px] text-center text-xs font-extrabold text-ink">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(
                                line.productId,
                                line.variantId,
                                line.quantity + 1
                              )
                            }
                            disabled={atLimit}
                            aria-label="Aumentar quantidade"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors hover:bg-blush-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="text-right shrink-0">
                          {(() => {
                            const cp = getEffectivePrice(product);
                            const isPromoLine = cp.isOnSale && unitPrice < cp.originalPrice;
                            return (
                              <>
                                {isPromoLine && (
                                  <p className="text-[10px] font-semibold text-ink-soft/75 line-through whitespace-nowrap tabular-nums">
                                    {formatBRL(cp.originalPrice * line.quantity)}
                                  </p>
                                )}
                                <p className="text-sm font-extrabold text-plum whitespace-nowrap tabular-nums">
                                  {formatBRL(unitPrice * line.quantity)}
                                </p>
                              </>
                            );
                          })()}
                          {atLimit && maxStock > 0 && (
                            <p className="text-[10px] font-semibold text-warning">
                              Máx. estoque ({maxStock})
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Rodapé / Cupom / Resumo */}
        {cart.length > 0 && (
          <div className="border-t border-rose-gold/15 bg-pearl px-5 py-4 space-y-3.5">
            {/* Cupom */}
            <div>
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-full bg-blush-100 px-3.5 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-success">
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                    {appliedCoupon.code} ({appliedCoupon.discountPercent}% OFF)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      removeCoupon();
                      setCouponMessage(null);
                    }}
                    className="font-bold text-ink-soft hover:text-danger cursor-pointer"
                  >
                    Remover
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Código do cupom"
                    aria-label="Código do cupom"
                    className="h-10 flex-1 rounded-full bg-blush-50 px-4 text-xs font-semibold uppercase tracking-wider text-ink placeholder:normal-case placeholder:tracking-normal placeholder:font-normal placeholder:text-ink-soft/70 lumina-border-rose focus:bg-pearl focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-full bg-blush-200 px-4 text-xs font-bold text-ink transition-colors hover:bg-blush-300 cursor-pointer"
                  >
                    Aplicar
                  </button>
                </form>
              )}
              {couponMessage && (
                <p
                  className={`mt-1.5 px-2 text-[11px] font-semibold ${
                    couponMessage.ok ? 'text-success' : 'text-danger'
                  }`}
                >
                  {couponMessage.text}
                </p>
              )}
            </div>

            {/* Valores */}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-soft">
                <span>Subtotal</span>
                <span className="font-bold text-ink">{formatBRL(cartSubtotal)}</span>
              </div>
              {cartDiscount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Desconto ({appliedCoupon?.code})</span>
                  <span className="font-bold">- {formatBRL(cartDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-soft text-xs">
                <span>Entrega / Retirada</span>
                <span>Combinado no pedido</span>
              </div>
              <div className="flex items-baseline justify-between border-t border-rose-gold/12 pt-2.5">
                <span className="text-sm font-bold text-ink">Total estimado</span>
                <span className="text-lg font-extrabold text-plum">
                  {formatBRL(cartEstimatedTotal)}
                </span>
              </div>
            </div>

            {/* CTAs */}
            <div className="space-y-2 pt-1">
              <Link
                href="/finalizar"
                onClick={() => setCartDrawerOpen(false)}
                className="lumina-sheen-btn flex h-12 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl transition-all hover:bg-ink lumina-shadow"
              >
                <span className="relative z-10">Finalizar pedido</span>
              </Link>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/sacola"
                  onClick={() => setCartDrawerOpen(false)}
                  className="flex h-10 items-center justify-center rounded-full bg-blush-100 text-xs font-bold text-ink transition-colors hover:bg-blush-200"
                >
                  Ver sacola
                </Link>
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(false)}
                  className="flex h-10 items-center justify-center rounded-full border border-rose-gold/25 text-xs font-bold text-ink-soft transition-colors hover:bg-blush-50 hover:text-ink cursor-pointer"
                >
                  Continuar comprando
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
