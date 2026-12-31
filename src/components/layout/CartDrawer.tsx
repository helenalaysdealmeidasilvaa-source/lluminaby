'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const savedScrollYRef = useRef(0);

  // Controle suave de montagem/entrada/saída (portal)
  useEffect(() => {
    if (cartDrawerOpen) {
      setMounted(true);
      const raf = requestAnimationFrame(() => {
        setVisible(true);
      });
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    const timer = window.setTimeout(() => {
      setMounted(false);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [cartDrawerOpen]);

  // Fecha com Escape e trava scroll real do body (Android Chrome + iOS Safari) enquanto aberta
  useEffect(() => {
    if (!cartDrawerOpen) return;

    const scrollY = window.scrollY;
    savedScrollYRef.current = scrollY;

    const html = document.documentElement;
    const body = document.body;

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'contain';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overscrollBehavior = 'contain';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      body.style.overscrollBehavior = prevBodyOverscroll;
      window.scrollTo({
        top: savedScrollYRef.current,
        behavior: 'instant' as ScrollBehavior,
      });
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [cartDrawerOpen, setCartDrawerOpen]);

  if (!mounted || typeof document === 'undefined') return null;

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

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center lg:items-stretch lg:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Sacola de compras"
    >
      {/* Overlay */}
      <div
        className={`absolute inset-0 bg-plum/45 backdrop-blur-[3px] lg:bg-plum/35 lg:backdrop-blur-[2px] transition-opacity duration-[280ms] ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={() => setCartDrawerOpen(false)}
      />

      {/* Mobile: Bottom Sheet | Desktop: Gaveta lateral congelada */}
      <aside
        className={`relative flex h-auto w-full max-h-[82dvh] flex-col overflow-hidden rounded-t-[28px] bg-[#FFFAF8] lumina-shadow-lg transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform lg:h-full lg:max-h-none lg:max-w-[430px] lg:rounded-none lg:bg-pearl ${
          visible
            ? 'translate-y-0 lg:translate-x-0'
            : 'translate-y-full lg:translate-y-0 lg:translate-x-full'
        }`}
      >
        {/* Drag handle (mobile) */}
        <div className="flex justify-center pt-3 pb-1 shrink-0 lg:hidden">
          <span
            aria-hidden="true"
            className="h-1.5 w-11 rounded-full bg-rose-gold/30"
          />
        </div>

        {/* Topo */}
        <div className="flex items-center justify-between border-b border-rose-gold/15 px-5 py-3.5 lg:py-4 shrink-0">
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush-100 text-plum ring-1 ring-rose-gold/15 transition-colors hover:bg-blush-200 lg:bg-blush-50 lg:text-ink lg:ring-0 cursor-pointer"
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
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain lumina-scroll px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-6 pb-[calc(24px+env(safe-area-inset-bottom))] lg:h-full lg:py-10">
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
          <div className="border-t border-rose-gold/15 bg-pearl px-5 py-4 pb-[calc(16px+env(safe-area-inset-bottom))] lg:pb-4 space-y-3.5 shrink-0">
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
    </div>,
    document.body
  );
}
