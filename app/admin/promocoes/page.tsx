'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Percent,
  Search,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn, formatBRL, normalizeText } from '@/lib/format';
import {
  calculatePromoPriceFromPercent,
  getEffectivePrice,
} from '@/lib/pricing';
import { Product } from '@/types/lumina';

type PromoMode = 'percent' | 'fixed';

export default function AdminPromocoesPage() {
  const { hydrated, products, applyPromotions, endPromotions, showToast } =
    useLuminaStore();

  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [promoMode, setPromoMode] = useState<PromoMode>('percent');
  const [valueDraft, setValueDraft] = useState('15');
  const [promoLabel, setPromoLabel] = useState('Oferta');
  const [submitting, setSubmitting] = useState(false);

  // Edição rápida em linha para promoções ativas
  const [editingPrices, setEditingPrices] = useState<Record<string, string>>({});
  const [editingLabels, setEditingLabels] = useState<Record<string, string>>({});

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const term = normalizeText(query);
    if (!term) return activeProducts;
    return activeProducts.filter((p) =>
      normalizeText(`${p.name} ${p.brand} ${p.category}`).includes(term)
    );
  }, [activeProducts, query]);

  const promoProducts = useMemo(
    () => products.filter((p) => getEffectivePrice(p).isOnSale),
    [products]
  );

  const numericValue = useMemo(() => {
    const parsed = Number(valueDraft.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : 0;
  }, [valueDraft]);

  const previewItems = useMemo(() => {
    return selectedIds
      .map((id) => activeProducts.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .map((product) => {
        const nextPromo =
          promoMode === 'percent'
            ? calculatePromoPriceFromPercent(product.price, numericValue)
            : Number(numericValue.toFixed(2));
        const valid =
          numericValue > 0 &&
          (promoMode === 'fixed' || numericValue < 100) &&
          nextPromo > 0 &&
          nextPromo < product.price;
        const discountPct = valid
          ? Math.max(
              1,
              Math.round(((product.price - nextPromo) / product.price) * 100)
            )
          : 0;
        return { product, nextPromo, valid, discountPct };
      });
  }, [selectedIds, activeProducts, promoMode, numericValue]);

  const hasInvalidPreview =
    previewItems.length > 0 && previewItems.some((item) => !item.valid);

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    setSelectedIds(filteredProducts.map((p) => p.id));
  };

  const handleApplyPromotions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) {
      showToast('Selecione pelo menos 1 produto.', 'warning');
      return;
    }
    if (hasInvalidPreview || numericValue <= 0) {
      showToast(
        'Confira o valor informado: o preço promocional deve ser maior que R$ 0,00 e menor que o preço normal.',
        'warning'
      );
      return;
    }

    setSubmitting(true);
    try {
      const cleanLabel = promoLabel.trim().slice(0, 24) || 'Oferta';
      const result = await applyPromotions(
        previewItems.map((item) => ({
          productId: item.product.id,
          promoPrice: item.nextPromo,
          promoLabel: cleanLabel,
        })),
        {
          productIds: selectedIds,
          mode: promoMode,
          value: numericValue,
          promoLabel: cleanLabel,
        }
      );
      if (result.ok) {
        setSelectedIds([]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveInlinePromo = async (product: Product) => {
    const rawPrice =
      editingPrices[product.id] ?? String(product.promoPrice ?? '');
    const parsedPrice = Number(rawPrice.replace(',', '.'));
    const nextLabel = (
      editingLabels[product.id] ??
      product.promoLabel ??
      'Oferta'
    )
      .trim()
      .slice(0, 24) || 'Oferta';

    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0 ||
      parsedPrice >= product.price
    ) {
      showToast(
        `O preço promocional deve ser maior que R$ 0,00 e menor que ${formatBRL(product.price)}.`,
        'warning'
      );
      return;
    }

    const res = await applyPromotions(
      [
        {
          productId: product.id,
          promoPrice: Number(parsedPrice.toFixed(2)),
          promoLabel: nextLabel,
        },
      ],
      {
        productIds: [product.id],
        mode: 'fixed',
        value: Number(parsedPrice.toFixed(2)),
        promoLabel: nextLabel,
      }
    );
    if (res.ok) {
      setEditingPrices((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      setEditingLabels((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
    }
  };

  const handleEndAll = async () => {
    if (promoProducts.length === 0) return;
    if (
      window.confirm(
        `Encerrar todas as ${promoProducts.length} promoções ativas e restaurar os preços originais?`
      )
    ) {
      await endPromotions(promoProducts.map((p) => p.id));
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl py-10 text-sm text-ink-soft">
        Carregando promoções...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Ofertas sincronizadas
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Promoções
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Ative descontos em 1 produto ou em lote. Home, Catálogo, Nécessaire,
            Sacola e Checkout atualizam automaticamente.
          </p>
        </div>

        <span className="inline-flex h-10 shrink-0 self-start sm:self-auto items-center gap-2 rounded-full bg-blush-100 px-4 text-xs font-extrabold text-plum lumina-border-rose-soft whitespace-nowrap tabular-nums">
          <Percent className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
          {promoProducts.length} {promoProducts.length === 1 ? 'oferta ativa' : 'ofertas ativas'}
        </span>
      </div>

      {/* Criador de promoções */}
      <form
        onSubmit={handleApplyPromotions}
        className="grid gap-6 lg:grid-cols-12"
      >
        {/* Coluna 1: Seleção de produtos */}
        <div className="lumina-card p-5 space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              1. Escolha os produtos
            </h2>
            <div className="flex items-center gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={selectAllFiltered}
                className="text-rose-500 hover:underline cursor-pointer"
              >
                Selecionar todos ({filteredProducts.length})
              </button>
              {selectedIds.length > 0 && (
                <>
                  <span className="text-rose-gold/40">·</span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-ink-soft hover:text-ink cursor-pointer"
                  >
                    Limpar ({selectedIds.length})
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-gold"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar produto por nome, marca ou categoria..."
              aria-label="Buscar produto para promoção"
              className="h-11 w-full rounded-full bg-blush-50 pl-11 pr-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />
          </div>

          <ul className="max-h-[420px] space-y-2 overflow-y-auto lumina-scroll pr-1">
            {filteredProducts.map((product) => {
              const checked = selectedIds.includes(product.id);
              const pricing = getEffectivePrice(product);
              return (
                <li key={product.id}>
                  <label
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border p-2.5 transition-colors cursor-pointer',
                      checked
                        ? 'border-plum bg-blush-100/80'
                        : 'border-rose-gold/15 bg-pearl hover:bg-blush-50'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProduct(product.id)}
                      className="h-4 w-4 shrink-0 accent-plum"
                    />
                    <img
                      src={product.imageCutout || product.imageOriginal}
                      alt=""
                      className="h-11 w-10 shrink-0 rounded-lg bg-blush-50 object-contain p-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        {product.name}
                      </p>
                      <p className="truncate text-[11px] text-ink-soft">
                        {product.brand} · {product.category}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {pricing.isOnSale ? (
                        <div className="flex flex-col items-end">
                          <span className="text-[10px] font-semibold text-ink-soft/75 line-through whitespace-nowrap tabular-nums">
                            {formatBRL(pricing.originalPrice)}
                          </span>
                          <span className="text-xs font-extrabold text-rose-500 whitespace-nowrap tabular-nums">
                            {formatBRL(pricing.currentPrice)} · -{pricing.discountPercent}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-extrabold text-plum whitespace-nowrap tabular-nums">
                          {formatBRL(pricing.originalPrice)}
                        </span>
                      )}
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Coluna 2: Regra da promoção + prévia */}
        <div className="lumina-card p-5 space-y-5 lg:col-span-5 flex flex-col">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            2. Defina o desconto
          </h2>

          <div
            role="radiogroup"
            aria-label="Tipo de promoção"
            className="grid grid-cols-2 gap-2 rounded-full bg-blush-100 p-1 lumina-border-rose-soft"
          >
            <button
              type="button"
              onClick={() => {
                setPromoMode('percent');
                setValueDraft('15');
              }}
              className={cn(
                'h-10 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer',
                promoMode === 'percent'
                  ? 'bg-pearl text-plum shadow-sm'
                  : 'text-ink-soft hover:text-ink'
              )}
            >
              Desconto (%)
            </button>
            <button
              type="button"
              onClick={() => {
                setPromoMode('fixed');
                const first = activeProducts.find((p) =>
                  selectedIds.includes(p.id)
                );
                setValueDraft(
                  first ? String(Math.max(1, Number((first.price * 0.8).toFixed(2)))) : ''
                );
              }}
              className={cn(
                'h-10 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer',
                promoMode === 'fixed'
                  ? 'bg-pearl text-plum shadow-sm'
                  : 'text-ink-soft hover:text-ink'
              )}
            >
              Preço fixo (R$)
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="promo-value"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft"
              >
                {promoMode === 'percent'
                  ? 'Desconto (%)'
                  : 'Novo preço (R$)'}
              </label>
              <input
                id="promo-value"
                type="number"
                step={promoMode === 'percent' ? '1' : '0.01'}
                min={promoMode === 'percent' ? '1' : '0.01'}
                max={promoMode === 'percent' ? '99' : undefined}
                value={valueDraft}
                onChange={(e) => setValueDraft(e.target.value)}
                placeholder={promoMode === 'percent' ? '15' : '44.90'}
                className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm font-bold text-ink lumina-border-rose focus:bg-pearl focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="promo-label"
                className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft"
              >
                Selo (opcional)
              </label>
              <input
                id="promo-label"
                type="text"
                maxLength={24}
                value={promoLabel}
                onChange={(e) => setPromoLabel(e.target.value)}
                placeholder="Ex: Oferta"
                className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
              />
            </div>
          </div>

          {/* Prévia em tempo real */}
          <div className="flex-1 rounded-2xl bg-blush-50/80 p-4 lumina-border-rose-soft space-y-2.5">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-gold">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Prévia em tempo real ({previewItems.length})
            </p>

            {previewItems.length === 0 ? (
              <p className="text-xs text-ink-soft">
                Marque um ou mais produtos ao lado para ver como ficarão os
                valores antes de aplicar.
              </p>
            ) : (
              <ul className="max-h-[200px] space-y-2 overflow-y-auto lumina-scroll pr-1">
                {previewItems.map(({ product, nextPromo, valid, discountPct }) => (
                  <li
                    key={product.id}
                    className={cn(
                      'rounded-xl px-3 py-2 text-xs',
                      valid ? 'bg-pearl lumina-border-rose-soft' : 'bg-danger/10 text-danger'
                    )}
                  >
                    <p className="truncate font-bold text-ink">{product.name}</p>
                    {valid ? (
                      <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                        <span className="text-ink-soft/75 line-through whitespace-nowrap tabular-nums">
                          De {formatBRL(product.price)}
                        </span>
                        <span className="text-ink-soft">→</span>
                        <strong className="text-plum whitespace-nowrap tabular-nums">
                          Por {formatBRL(nextPromo)}
                        </strong>
                        <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-extrabold text-pearl whitespace-nowrap tabular-nums shrink-0">
                          -{discountPct}%
                        </span>
                      </p>
                    ) : (
                      <p className="mt-0.5 flex items-center gap-1 font-semibold">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Precisa ser menor que{' '}
                          <span className="whitespace-nowrap tabular-nums">
                            {formatBRL(product.price)}
                          </span>
                        </span>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || selectedIds.length === 0 || hasInvalidPreview || numericValue <= 0}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink disabled:opacity-50 cursor-pointer"
          >
            <Tag className="h-4 w-4" aria-hidden="true" />
            {submitting
              ? 'Aplicando...'
              : selectedIds.length > 1
                ? `Aplicar em ${selectedIds.length} produtos`
                : 'Aplicar promoção'}
          </button>
        </div>
      </form>

      {/* Lista de promoções ativas */}
      <section className="lumina-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
              Promoções ativas ({promoProducts.length})
            </h2>
            <p className="text-xs text-ink-soft">
              Ajuste o preço promocional ou encerre para voltar automaticamente
              ao valor normal.
            </p>
          </div>
          {promoProducts.length > 1 && (
            <button
              type="button"
              onClick={() => void handleEndAll()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-danger/25 px-4 text-xs font-bold text-danger hover:bg-danger/10 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Encerrar todas
            </button>
          )}
        </div>

        {promoProducts.length === 0 ? (
          <div className="rounded-2xl bg-blush-50 p-8 text-center text-sm text-ink-soft">
            Nenhum produto em promoção no momento. Quando você ativar uma
            oferta acima, a seção <strong>Ofertas da LUMINÁ</strong> aparece
            automaticamente na Home.
          </div>
        ) : (
          <div className="space-y-3">
            {promoProducts.map((product) => {
              const pricing = getEffectivePrice(product);
              const priceDraft =
                editingPrices[product.id] ?? String(pricing.currentPrice.toFixed(2));
              const labelDraft =
                editingLabels[product.id] ?? product.promoLabel ?? 'Oferta';

              return (
                <div
                  key={product.id}
                  className="flex flex-col gap-3 rounded-2xl bg-blush-50/70 p-4 lumina-border-rose-soft md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={product.imageCutout || product.imageOriginal}
                      alt=""
                      className="h-14 w-12 shrink-0 rounded-xl bg-pearl object-contain p-1"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {product.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                        <span className="text-ink-soft/75 line-through whitespace-nowrap tabular-nums">
                          {formatBRL(pricing.originalPrice)}
                        </span>
                        <span className="font-extrabold text-plum whitespace-nowrap tabular-nums">
                          {formatBRL(pricing.currentPrice)}
                        </span>
                        <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-pearl whitespace-nowrap tabular-nums shrink-0">
                          -{pricing.discountPercent}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={priceDraft}
                      aria-label={`Preço promocional de ${product.name}`}
                      onChange={(e) =>
                        setEditingPrices((prev) => ({
                          ...prev,
                          [product.id]: e.target.value,
                        }))
                      }
                      className="h-9 w-24 rounded-full bg-pearl px-3 text-center text-xs font-bold text-plum lumina-border-rose focus:outline-none tabular-nums"
                    />
                    <input
                      type="text"
                      maxLength={24}
                      value={labelDraft}
                      aria-label={`Selo de ${product.name}`}
                      onChange={(e) =>
                        setEditingLabels((prev) => ({
                          ...prev,
                          [product.id]: e.target.value,
                        }))
                      }
                      className="h-9 w-28 rounded-full bg-pearl px-3 text-xs text-ink lumina-border-rose focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveInlinePromo(product)}
                      className="inline-flex h-9 items-center gap-1 rounded-full bg-plum px-3.5 text-xs font-bold text-pearl hover:bg-ink cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Salvar
                    </button>
                    <button
                      type="button"
                      onClick={() => void endPromotions([product.id])}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-danger/25 bg-pearl px-3.5 text-xs font-bold text-danger hover:bg-danger/10 cursor-pointer"
                    >
                      Encerrar promoção
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
