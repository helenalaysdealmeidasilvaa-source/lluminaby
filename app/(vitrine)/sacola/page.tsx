'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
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

export default function SacolaPage() {
  const {
    hydrated,
    products,
    cart,
    cartCount,
    cartSubtotal,
    cartDiscount,
    cartEstimatedTotal,
    cartNotes,
    setCartNotes,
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
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput);
    setCouponFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-ink-soft">
        Carregando sua sacola...
      </div>
    );
  }

  return (
    <div className="bg-blush-50 min-h-[70vh]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-8">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Revisão do pedido
          </p>
          <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Sua <em className="italic font-medium">Sacola</em>
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            {cartCount === 0
              ? 'Nenhum item selecionado ainda.'
              : `${cartCount} ${cartCount === 1 ? 'item pronto' : 'itens prontos'} para enviar como solicitação.`}
          </p>
        </div>

        {/* Banner Desfazer remoção */}
        {lastRemovedCartItem && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-blush-100 px-4 py-3 text-sm text-ink lumina-border-rose-soft">
            <span>
              Item removido:{' '}
              <strong>{lastRemovedCartItem.productName}</strong>
              {lastRemovedCartItem.variantName
                ? ` (${lastRemovedCartItem.variantName})`
                : ''}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={undoRemoveFromCart}
                className="inline-flex items-center gap-1.5 rounded-full bg-pearl px-3.5 py-1.5 text-xs font-bold text-rose-500 hover:bg-blush-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Desfazer
              </button>
              <button
                type="button"
                onClick={clearLastRemoved}
                aria-label="Dispensar"
                className="p-1 text-ink-soft hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="lumina-card mx-auto flex max-w-xl flex-col items-center px-6 py-16 text-center">
            <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-blush-100 text-rose-gold mb-4">
              <ShoppingBag className="h-9 w-9" aria-hidden="true" />
            </span>
            <h2 className="font-serif text-3xl font-semibold text-ink">
              Sua sacola está vazia
            </h2>
            <p className="mt-2 text-sm text-ink-soft max-w-sm">
              Explore o catálogo da LUMINÁ para escolher seus produtos de
              maquiagem, skincare e acessórios.
            </p>
            <Link
              href="/catalogo"
              className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-plum px-8 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink"
            >
              Explorar catálogo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Lista de itens + observação */}
            <div className="lg:col-span-8 space-y-4">
              {cart.map((line) => {
                const product = products.find((p) => p.id === line.productId);
                if (!product) return null;
                const unitPrice = getUnitPrice(product, line.variantId);
                const maxStock = getAvailableStock(product, line.variantId);
                const variantLabel = getVariantLabel(product, line.variantId);
                const atLimit = line.quantity >= maxStock;

                return (
                  <article
                    key={`${line.productId}-${line.variantId ?? 'base'}`}
                    className="lumina-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                  >
                    <Link
                      href={`/produto/${product.slug}`}
                      className="h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-blush-100"
                    >
                      <img
                        src={product.imageOriginal || product.imageCutout}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col gap-3 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-rose-gold">
                            {product.brand}
                          </p>
                          <Link
                            href={`/produto/${product.slug}`}
                            className="text-sm sm:text-base font-bold text-ink hover:text-rose-500"
                          >
                            {product.name}
                          </Link>
                          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-ink-soft">
                            {(() => {
                              const sp = getEffectivePrice(product);
                              if (sp.isOnSale && unitPrice < sp.originalPrice) {
                                return (
                                  <>
                                    <span className="text-ink-soft/75 line-through whitespace-nowrap tabular-nums shrink-0">
                                      {formatBRL(sp.originalPrice)}
                                    </span>
                                    <span className="font-bold text-plum whitespace-nowrap tabular-nums shrink-0">
                                      {formatBRL(unitPrice)} un.
                                    </span>
                                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-extrabold text-pearl whitespace-nowrap tabular-nums shrink-0">
                                      -{sp.discountPercent}%
                                    </span>
                                  </>
                                );
                              }
                              return (
                                <span className="whitespace-nowrap tabular-nums shrink-0">
                                  {formatBRL(unitPrice)} un.
                                </span>
                              );
                            })()}
                            {variantLabel && (
                              <span className="rounded-full bg-blush-100 px-2.5 py-0.5 text-[11px] font-bold text-ink">
                                Tom: {variantLabel}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(line.productId, line.variantId)
                          }
                          aria-label={`Remover ${product.name}`}
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-blush-100 hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-full bg-blush-50 p-1 lumina-border-rose-soft">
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
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-pearl cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-[30px] text-center text-sm font-extrabold text-ink">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={atLimit}
                            onClick={() =>
                              updateCartQuantity(
                                line.productId,
                                line.variantId,
                                line.quantity + 1
                              )
                            }
                            aria-label="Aumentar quantidade"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-pearl disabled:opacity-35 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="text-right shrink-0">
                          {(() => {
                            const sp = getEffectivePrice(product);
                            if (sp.isOnSale && unitPrice < sp.originalPrice) {
                              return (
                                <p className="text-[11px] font-semibold text-ink-soft/75 line-through whitespace-nowrap tabular-nums">
                                  {formatBRL(sp.originalPrice * line.quantity)}
                                </p>
                              );
                            }
                            return null;
                          })()}
                          <p className="text-base font-extrabold text-plum whitespace-nowrap tabular-nums">
                            {formatBRL(unitPrice * line.quantity)}
                          </p>
                          {atLimit && (
                            <p className="text-[10px] font-bold text-warning">
                              Máx. em estoque ({maxStock})
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Observação do pedido */}
              <div className="lumina-card p-5 space-y-2">
                <label
                  htmlFor="cart-notes"
                  className="block text-xs font-extrabold uppercase tracking-[0.14em] text-ink"
                >
                  Observação do pedido (opcional)
                </label>
                <textarea
                  id="cart-notes"
                  rows={3}
                  value={cartNotes}
                  onChange={(e) => setCartNotes(e.target.value)}
                  placeholder="Ex: É para presente, prefiro entrega após as 18h, dúvidas sobre tom..."
                  className="w-full rounded-2xl bg-blush-50 px-4 py-3 text-sm text-ink placeholder:text-ink-soft/65 lumina-border-rose focus:bg-pearl focus:outline-none"
                />
              </div>
            </div>

            {/* Resumo */}
            <aside className="lg:col-span-4">
              <div className="lumina-card sticky top-24 p-6 space-y-5">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Resumo do pedido
                </h2>

                {/* Cupom */}
                <div>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-full bg-blush-100 px-4 py-2.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-success">
                        <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                        {appliedCoupon.code} ({appliedCoupon.discountPercent}% OFF)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          removeCoupon();
                          setCouponFeedback(null);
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
                        onChange={(e) =>
                          setCouponInput(e.target.value.toUpperCase())
                        }
                        placeholder="Código do cupom"
                        aria-label="Código do cupom"
                        className="h-11 flex-1 rounded-full bg-blush-50 px-4 text-xs font-bold uppercase tracking-wider text-ink placeholder:normal-case placeholder:tracking-normal placeholder:font-normal lumina-border-rose focus:bg-pearl focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-11 rounded-full bg-blush-200 px-4 text-xs font-bold text-ink hover:bg-blush-300 cursor-pointer"
                      >
                        Aplicar
                      </button>
                    </form>
                  )}
                  {couponFeedback && (
                    <p
                      className={`mt-1.5 px-2 text-xs font-semibold ${
                        couponFeedback.ok ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {couponFeedback.text}
                    </p>
                  )}
                </div>

                {/* Totais */}
                <div className="space-y-2 border-t border-rose-gold/12 pt-4 text-sm">
                  <div className="flex justify-between text-ink-soft">
                    <span>Subtotal</span>
                    <span className="font-bold text-ink">
                      {formatBRL(cartSubtotal)}
                    </span>
                  </div>
                  {cartDiscount > 0 && (
                    <div className="flex justify-between text-success">
                      <span>Desconto ({appliedCoupon?.code})</span>
                      <span className="font-bold">
                        - {formatBRL(cartDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-ink-soft">
                    <span>Entrega / Retirada</span>
                    <span>
                      {storeSettings.deliveryFee !== null
                        ? `${formatBRL(storeSettings.deliveryFee)} (estimado)`
                        : 'Combinado com a loja'}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-rose-gold/12 pt-3">
                    <span className="text-sm font-bold text-ink">
                      Total estimado
                    </span>
                    <span className="text-2xl font-extrabold text-plum">
                      {formatBRL(cartEstimatedTotal)}
                    </span>
                  </div>
                </div>

                <p className="rounded-2xl bg-blush-50 p-3 text-xs leading-relaxed text-ink-soft lumina-border-rose-soft">
                  Nenhuma cobrança será feita agora. Você enviará a solicitação
                  e a LUMINÁ confirmará estoque, taxa de entrega e pagamento no
                  seu WhatsApp.
                </p>

                <div className="space-y-2.5">
                  <Link
                    href="/finalizar"
                    className="lumina-sheen-btn flex h-12 w-full items-center justify-center gap-2 rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink lumina-shadow"
                  >
                    <span className="relative z-10">Ir para finalização</span>
                    <ArrowRight className="h-4 w-4 relative z-10" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/catalogo"
                    className="flex h-11 w-full items-center justify-center rounded-full border border-rose-gold/25 text-xs font-bold text-ink hover:bg-blush-50"
                  >
                    Continuar comprando
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
