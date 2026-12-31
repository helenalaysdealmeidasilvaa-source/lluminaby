'use client';

import React, { useEffect, useState } from 'react';
import { Copy, Plus, Trash2, Upload, X } from 'lucide-react';
import { DEMO_CATEGORIES } from '@/data/demo-data';
import { uploadProductMedia } from '@/services/productsService';
import { slugify } from '@/lib/format';
import {
  HeroTheme,
  NecessaireGroup,
  Product,
  ProductVariant,
} from '@/types/lumina';

const DEFAULT_HERO_THEME: HeroTheme = {
  bgA: '#F7C7C7',
  bgB: '#FDECEA',
  bgDeep: '#DF9A9E',
  glow: '#FFF5F3',
  accent: '#B76E58',
  ink: '#3B2226',
};

const NECESSAIRE_GROUPS: NecessaireGroup[] = [
  'Skincare',
  'Pele Glow',
  'Olhos',
  'Lábios',
];

export interface ProductFormPayload
  extends Omit<Product, 'id' | 'slug'> {
  slug: string;
}

interface ProductFormModalProps {
  product: Product | null; // null = novo produto
  onClose: () => void;
  onSave: (payload: ProductFormPayload, existingId?: string) => void;
  onDuplicate?: (productId: string) => void;
  onDelete?: (productId: string) => void;
}

export function ProductFormModal({
  product,
  onClose,
  onSave,
  onDuplicate,
  onDelete,
}: ProductFormModalProps) {
  const [name, setName] = useState(product?.name ?? '');
  const [slug, setSlug] = useState(product?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [brand, setBrand] = useState(product?.brand ?? '');
  const [categorySlug, setCategorySlug] = useState<string>(
    product?.categorySlug ?? DEMO_CATEGORIES[0].slug
  );
  const [shortDescription, setShortDescription] = useState(
    product?.shortDescription ?? ''
  );
  const [description, setDescription] = useState(product?.description ?? '');
  const [howToUse, setHowToUse] = useState(product?.howToUse ?? '');
  const [careNotes, setCareNotes] = useState(product?.careNotes ?? '');

  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [compareAtPrice, setCompareAtPrice] = useState(
    product?.compareAtPrice ? String(product.compareAtPrice) : ''
  );
  const [promoActive, setPromoActive] = useState(Boolean(product?.promoActive));
  const [promoPrice, setPromoPrice] = useState(
    product?.promoPrice ? String(product.promoPrice) : ''
  );
  const [promoLabel, setPromoLabel] = useState(product?.promoLabel ?? 'Oferta');
  const [stock, setStock] = useState(product ? String(product.stock) : '10');
  const [lowStockThreshold, setLowStockThreshold] = useState(
    product ? String(product.lowStockThreshold) : '3'
  );

  const [imageCutout, setImageCutout] = useState(product?.imageCutout ?? '');
  const [imageOriginal, setImageOriginal] = useState(
    product?.imageOriginal ?? ''
  );

  const [badge, setBadge] = useState<'Nenhum' | 'Novo' | 'Favorito' | 'Promoção'>(
    product?.badge ?? 'Nenhum'
  );
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [isNew, setIsNew] = useState(product?.isNew ?? false);
  const [isBestseller, setIsBestseller] = useState(
    product?.isBestseller ?? false
  );
  const [isFeaturedHero, setIsFeaturedHero] = useState(
    product?.isFeaturedHero ?? false
  );
  const [heroKeyword, setHeroKeyword] = useState(product?.heroKeyword ?? '');
  const [heroOrder, setHeroOrder] = useState(
    product?.heroOrder ? String(product.heroOrder) : '6'
  );
  const [necessaireGroup, setNecessaireGroup] = useState<string>(
    product?.necessaireGroup ?? ''
  );

  const [variants, setVariants] = useState<ProductVariant[]>(
    product?.variants ?? []
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const result = await uploadProductMedia(file);
    if (!result.ok || !result.url) {
      setError(
        result.error ||
          'Selecione um arquivo de imagem válido (PNG, JPG ou WebP até 5 MB).'
      );
      return;
    }
    setter(result.url);
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `var-${Date.now().toString(36)}-${prev.length}`,
        name: '',
        sku: '',
        colorHex: '#C96F7B',
        stock: 5,
      },
    ]);
  };

  const updateVariantRow = (
    idx: number,
    partial: Partial<ProductVariant>
  ) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, ...partial } : v))
    );
  };

  const removeVariantRow = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedPrice = Number(price.replace(',', '.'));
    if (trimmedName.length < 2) {
      setError('Informe o nome do produto.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Informe um preço válido maior que zero.');
      return;
    }

    const parsedCompareAt = compareAtPrice.trim()
      ? Number(compareAtPrice.replace(',', '.'))
      : null;
    if (
      parsedCompareAt !== null &&
      (!Number.isFinite(parsedCompareAt) || parsedCompareAt <= 0)
    ) {
      setError('Preço antigo inválido.');
      return;
    }

    const parsedPromoPrice = promoPrice.trim()
      ? Number(promoPrice.replace(',', '.'))
      : null;
    if (promoActive) {
      if (
        parsedPromoPrice === null ||
        !Number.isFinite(parsedPromoPrice) ||
        parsedPromoPrice <= 0 ||
        parsedPromoPrice >= parsedPrice
      ) {
        setError(
          'O preço promocional deve ser maior que R$ 0,00 e menor que o preço normal.'
        );
        return;
      }
    }

    const cleanedVariants = variants
      .map((v) => ({
        ...v,
        name: v.name.trim(),
        sku: v.sku?.trim() || undefined,
        stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
      }))
      .filter((v) => v.name.length > 0);

    const computedStock =
      cleanedVariants.length > 0
        ? cleanedVariants.reduce((sum, v) => sum + v.stock, 0)
        : Math.max(0, Math.floor(Number(stock) || 0));

    const categoryObj = DEMO_CATEGORIES.find((c) => c.slug === categorySlug);
    const resolvedOriginal =
      imageOriginal.trim() ||
      imageCutout.trim() ||
      '/produtos/originais/05-iluminador-bastao-vivai-baby.jpg';
    const resolvedCutout = imageCutout.trim() || resolvedOriginal;

    setError(null);
    onSave(
      {
        name: trimmedName,
        slug: slugify(slug || trimmedName),
        brand: brand.trim() || 'LUMINÁ',
        category: categoryObj?.name ?? 'Pele',
        categorySlug,
        shortDescription: shortDescription.trim(),
        description: description.trim() || shortDescription.trim(),
        howToUse: howToUse.trim(),
        careNotes: careNotes.trim() || undefined,
        price: Number(parsedPrice.toFixed(2)),
        compareAtPrice:
          parsedCompareAt !== null ? Number(parsedCompareAt.toFixed(2)) : null,
        promoActive,
        promoPrice:
          promoActive && parsedPromoPrice !== null
            ? Number(parsedPromoPrice.toFixed(2))
            : null,
        promoLabel: promoActive ? promoLabel.trim().slice(0, 24) || 'Oferta' : null,
        stock: computedStock,
        lowStockThreshold: Math.max(0, Math.floor(Number(lowStockThreshold) || 0)),
        badge: badge === 'Nenhum' ? null : badge,
        imageCutout: resolvedCutout,
        imageOriginal: resolvedOriginal,
        isActive,
        isNew,
        isBestseller,
        isFeaturedHero,
        heroOrder: isFeaturedHero
          ? Math.max(1, Math.floor(Number(heroOrder) || 1))
          : undefined,
        heroKeyword: isFeaturedHero
          ? (heroKeyword.trim() || trimmedName.split(' ')[0]).toUpperCase()
          : undefined,
        heroTheme: isFeaturedHero
          ? product?.heroTheme ?? DEFAULT_HERO_THEME
          : product?.heroTheme,
        necessaireGroup: necessaireGroup
          ? (necessaireGroup as NecessaireGroup)
          : undefined,
        variants: cleanedVariants,
      },
      product?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-plum/45 p-3 sm:p-5 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={product ? `Editar ${product.name}` : 'Novo produto'}
    >
      <div className="lumina-card-lg flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden bg-pearl">
        {/* Topo */}
        <div className="flex items-center justify-between border-b border-rose-gold/15 px-5 py-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-gold">
              Catálogo
            </p>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              {product ? 'Editar produto' : 'Novo produto'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush-50 text-ink hover:bg-blush-200 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Formulário rolável */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto lumina-scroll px-5 py-5 space-y-6">
            {/* Dados principais */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Nome do produto *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Ex: Gloss Labial Brilho Rosé"
                  className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Slug (URL)
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="gloss-labial-brilho-rose"
                  className="h-11 w-full rounded-full bg-blush-50 px-4 text-xs font-mono text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Marca
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Ex: Ruby Rose, Vivai..."
                  className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Categoria
                </label>
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="min-h-[44px] w-full rounded-full bg-blush-50 px-4 py-2 text-sm leading-normal text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                >
                  {DEMO_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Selo no card
                </label>
                <select
                  value={badge}
                  onChange={(e) =>
                    setBadge(
                      e.target.value as 'Nenhum' | 'Novo' | 'Favorito' | 'Promoção'
                    )
                  }
                  className="min-h-[44px] w-full rounded-full bg-blush-50 px-4 py-2 text-sm leading-normal text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                >
                  <option value="Nenhum">Nenhum</option>
                  <option value="Novo">Novo</option>
                  <option value="Favorito">Favorito</option>
                  <option value="Promoção">Promoção</option>
                </select>
              </div>
            </div>

            {/* Preço e estoque */}
            <div className="grid gap-3.5 sm:grid-cols-4 rounded-2xl bg-blush-50/70 p-4 lumina-border-rose-soft">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                  Preço (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="29.90"
                  className="h-11 w-full rounded-full bg-pearl px-3.5 text-sm font-bold text-ink lumina-border-rose focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                  Preço antigo (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  placeholder="Opcional"
                  className="h-11 w-full rounded-full bg-pearl px-3.5 text-sm text-ink lumina-border-rose focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                  Estoque
                </label>
                <input
                  type="number"
                  min="0"
                  disabled={variants.length > 0}
                  value={
                    variants.length > 0
                      ? variants.reduce((s, v) => s + (Number(v.stock) || 0), 0)
                      : stock
                  }
                  onChange={(e) => setStock(e.target.value)}
                  className="h-11 w-full rounded-full bg-pearl px-3.5 text-sm font-bold text-ink lumina-border-rose focus:outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                  Alerta mín.
                </label>
                <input
                  type="number"
                  min="0"
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value)}
                  className="h-11 w-full rounded-full bg-pearl px-3.5 text-sm text-ink lumina-border-rose focus:outline-none"
                />
              </div>
            </div>

            {/* Promoção rápida */}
            <div className="rounded-2xl border border-rose-500/20 bg-blush-50/60 p-4 space-y-3">
              <label className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-plum cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoActive}
                  onChange={(e) => setPromoActive(e.target.checked)}
                  className="h-4 w-4 accent-plum"
                />
                Ativar promoção neste produto
              </label>

              {promoActive && (
                <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                      Preço promo (R$) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={promoPrice}
                      onChange={(e) => setPromoPrice(e.target.value)}
                      placeholder="Ex: 24.90"
                      className="h-10 w-full rounded-full bg-pearl px-3.5 text-sm font-bold text-plum lumina-border-rose focus:outline-none tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                      Selo curto
                    </label>
                    <input
                      type="text"
                      maxLength={24}
                      value={promoLabel}
                      onChange={(e) => setPromoLabel(e.target.value)}
                      placeholder="Oferta"
                      className="h-10 w-full rounded-full bg-pearl px-3.5 text-xs text-ink lumina-border-rose focus:outline-none"
                    />
                  </div>
                  <div className="text-xs font-bold text-ink-soft pb-2">
                    {(() => {
                      const base = Number(price.replace(',', '.'));
                      const promo = Number(promoPrice.replace(',', '.'));
                      if (
                        Number.isFinite(base) &&
                        Number.isFinite(promo) &&
                        promo > 0 &&
                        promo < base
                      ) {
                        const pct = Math.max(
                          1,
                          Math.round(((base - promo) / base) * 100)
                        );
                        return (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/12 px-3 py-1 text-rose-500 whitespace-nowrap tabular-nums">
                            Desconto: -{pct}%
                          </span>
                        );
                      }
                      return (
                        <span className="text-[11px] text-danger">
                          Menor que R$ {price || '0'}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>

            {/* Textos */}
            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Descrição curta
                </label>
                <input
                  type="text"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Resumo exibido na vitrine e abaixo do título"
                  className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                  Descrição completa
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-2xl bg-blush-50 px-4 py-3 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                    Como usar
                  </label>
                  <textarea
                    rows={2}
                    value={howToUse}
                    onChange={(e) => setHowToUse(e.target.value)}
                    className="w-full rounded-2xl bg-blush-50 px-4 py-2.5 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                    Cuidados (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={careNotes}
                    onChange={(e) => setCareNotes(e.target.value)}
                    className="w-full rounded-2xl bg-blush-50 px-4 py-2.5 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Imagens */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-rose-gold/15 p-4 space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-ink">
                  Imagem original (URL ou upload)
                </p>
                {imageOriginal && (
                  <img
                    src={imageOriginal}
                    alt="Preview original"
                    className="h-28 w-24 rounded-xl object-cover bg-blush-100"
                  />
                )}
                <input
                  type="text"
                  value={imageOriginal}
                  onChange={(e) => setImageOriginal(e.target.value)}
                  placeholder="/produtos/originais/... ou https://..."
                  className="h-10 w-full rounded-full bg-blush-50 px-3.5 text-xs text-ink lumina-border-rose focus:outline-none"
                />
                <label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-blush-100 px-3.5 text-xs font-bold text-ink hover:bg-blush-200 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Enviar do dispositivo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, setImageOriginal)}
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-rose-gold/15 p-4 space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-ink">
                  Imagem recortada PNG (Hero/Nécessaire)
                </p>
                {imageCutout && (
                  <img
                    src={imageCutout}
                    alt="Preview recortada"
                    className="h-28 w-24 rounded-xl object-contain p-1 bg-blush-100"
                  />
                )}
                <input
                  type="text"
                  value={imageCutout}
                  onChange={(e) => setImageCutout(e.target.value)}
                  placeholder="/produtos/recortados/... ou https://..."
                  className="h-10 w-full rounded-full bg-blush-50 px-3.5 text-xs text-ink lumina-border-rose focus:outline-none"
                />
                <label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-blush-100 px-3.5 text-xs font-bold text-ink hover:bg-blush-200 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Enviar do dispositivo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, setImageCutout)}
                  />
                </label>
              </div>
            </div>

            {/* Variações */}
            <div className="rounded-2xl border border-rose-gold/15 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                    Variações / Tons ({variants.length})
                  </h3>
                  <p className="text-[11px] text-ink-soft">
                    Quando há variações, o estoque total é a soma dos tons.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addVariantRow}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-blush-100 px-3.5 text-xs font-bold text-ink hover:bg-blush-200 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Adicionar tom
                </button>
              </div>

              {variants.map((v, idx) => (
                <div
                  key={v.id}
                  className="grid gap-2 sm:grid-cols-12 items-center rounded-xl bg-blush-50 p-2.5"
                >
                  <input
                    type="text"
                    value={v.name}
                    onChange={(e) =>
                      updateVariantRow(idx, { name: e.target.value })
                    }
                    placeholder="Nome (ex: Marrom)"
                    className="sm:col-span-4 h-9 rounded-full bg-pearl px-3 text-xs text-ink lumina-border-rose-soft"
                  />
                  <div className="sm:col-span-3 flex items-center gap-1.5">
                    <input
                      type="color"
                      value={v.colorHex || '#C96F7B'}
                      onChange={(e) =>
                        updateVariantRow(idx, { colorHex: e.target.value })
                      }
                      aria-label="Cor da variação"
                      className="h-9 w-9 shrink-0 rounded-full border border-rose-gold/25 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={v.colorHex ?? ''}
                      onChange={(e) =>
                        updateVariantRow(idx, { colorHex: e.target.value })
                      }
                      placeholder="#5A3A2B"
                      className="h-9 w-full rounded-full bg-pearl px-2.5 text-[11px] font-mono text-ink lumina-border-rose-soft"
                    />
                  </div>
                  <input
                    type="number"
                    min="0"
                    value={v.stock}
                    onChange={(e) =>
                      updateVariantRow(idx, {
                        stock: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      })
                    }
                    aria-label="Estoque do tom"
                    placeholder="Qtd"
                    className="sm:col-span-2 h-9 rounded-full bg-pearl px-3 text-xs font-bold text-ink lumina-border-rose-soft"
                  />
                  <input
                    type="text"
                    value={v.sku ?? ''}
                    onChange={(e) =>
                      updateVariantRow(idx, { sku: e.target.value })
                    }
                    placeholder="SKU"
                    className="sm:col-span-2 h-9 rounded-full bg-pearl px-2.5 text-[11px] text-ink lumina-border-rose-soft"
                  />
                  <button
                    type="button"
                    onClick={() => removeVariantRow(idx)}
                    aria-label="Remover variação"
                    className="sm:col-span-1 inline-flex h-9 w-9 items-center justify-center rounded-full text-danger hover:bg-danger/10 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            {/* Controles da Vitrine */}
            <div className="rounded-2xl bg-blush-50/70 p-4 space-y-4 lumina-border-rose-soft">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                Exibição na Vitrine
              </h3>

              <div className="flex flex-wrap gap-4 text-xs font-bold text-ink">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-plum"
                  />
                  Ativo na loja
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNew}
                    onChange={(e) => setIsNew(e.target.checked)}
                    className="h-4 w-4 accent-plum"
                  />
                  Novidade
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBestseller}
                    onChange={(e) => setIsBestseller(e.target.checked)}
                    className="h-4 w-4 accent-plum"
                  />
                  Mais vendido
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeaturedHero}
                    onChange={(e) => setIsFeaturedHero(e.target.checked)}
                    className="h-4 w-4 accent-plum"
                  />
                  Exibir no Hero 2.5D
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                    Grupo da Nécessaire
                  </label>
                  <select
                    value={necessaireGroup}
                    onChange={(e) => setNecessaireGroup(e.target.value)}
                    className="min-h-[40px] w-full rounded-full bg-pearl px-3.5 py-2 text-xs leading-normal font-bold text-ink lumina-border-rose-soft"
                  >
                    <option value="">Não exibir na Nécessaire</option>
                    {NECESSAIRE_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                {isFeaturedHero && (
                  <>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                        Palavra gigante (Hero)
                      </label>
                      <input
                        type="text"
                        value={heroKeyword}
                        onChange={(e) =>
                          setHeroKeyword(e.target.value.toUpperCase())
                        }
                        placeholder="GLOW"
                        className="h-10 w-full rounded-full bg-pearl px-3.5 text-xs font-extrabold uppercase tracking-wider text-ink lumina-border-rose-soft"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                        Ordem no Hero
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={heroOrder}
                        onChange={(e) => setHeroOrder(e.target.value)}
                        className="h-10 w-full rounded-full bg-pearl px-3.5 text-xs font-bold text-ink lumina-border-rose-soft"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-danger/10 px-4 py-2.5 text-xs font-bold text-danger">
                {error}
              </p>
            )}
          </div>

          {/* Rodapé */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rose-gold/15 bg-pearl px-5 py-4">
            <div className="flex items-center gap-2">
              {product && onDuplicate && (
                <button
                  type="button"
                  onClick={() => onDuplicate(product.id)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-blush-100 px-4 text-xs font-bold text-ink hover:bg-blush-200 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Duplicar
                </button>
              )}
              {product && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(product.id)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-danger/30 px-4 text-xs font-bold text-danger hover:bg-danger/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Excluir
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-full border border-rose-gold/25 px-5 text-xs font-bold text-ink-soft hover:bg-blush-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-10 rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
              >
                Salvar produto
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
