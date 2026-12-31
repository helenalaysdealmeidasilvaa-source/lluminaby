'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { ProductCard } from '@/components/product/ProductCard';
import { flyToBag } from '@/lib/flyToBag';
import { cn, digitsOnly, formatBRL, formatDateBR, formatPublicAuthorName } from '@/lib/format';
import { getEffectivePrice } from '@/lib/pricing';

interface ProductDetailViewProps {
  slug: string;
}

export function ProductDetailView({ slug }: ProductDetailViewProps) {
  const router = useRouter();
  const {
    hydrated,
    products,
    reviews,
    orders,
    storeSettings,
    customerSession,
    addToCart,
    toggleFavorite,
    isFavorite,
    addReview,
    getAvailableStock,
    getUnitPrice,
    showToast,
  } = useLuminaStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug && p.isActive) ?? null,
    [products, slug]
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<string | null>('descricao');
  const [popCount, setPopCount] = useState(0);

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const mainImageRef = useRef<HTMLDivElement>(null);

  // Inicializa variação padrão quando o produto carrega
  useEffect(() => {
    if (!product) return;
    if (product.variants.length > 0) {
      const firstInStock =
        product.variants.find((v) => v.stock > 0)?.id ?? product.variants[0].id;
      setSelectedVariantId(firstInStock);
    } else {
      setSelectedVariantId(null);
    }
    setActiveImageIdx(0);
    setQuantity(1);
  }, [product?.id]);

  // Fecha lightbox com Escape
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  if (!hydrated && !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-ink-soft">
        Carregando produto...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-4xl font-semibold text-ink">
          Produto não encontrado
        </h1>
        <p className="mt-3 text-sm text-ink-soft">
          Esse item pode estar temporariamente indisponível ou o endereço foi alterado.
        </p>
        <Link
          href="/catalogo"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-plum px-7 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
        >
          Voltar ao catálogo
        </Link>
      </div>
    );
  }

  const images = [
    {
      src: product.imageOriginal || product.imageCutout,
      label: 'Foto original',
      contain: false,
    },
    ...(product.imageCutout && product.imageCutout !== product.imageOriginal
      ? [
          {
            src: product.imageCutout,
            label: 'Foto recortada',
            contain: true,
          },
        ]
      : []),
  ];

  const currentImage = images[activeImageIdx] ?? images[0];
  const activeVariantId =
    product.variants.length > 0 ? selectedVariantId : null;
  const availableStock = getAvailableStock(product, activeVariantId);
  const unitPrice = getUnitPrice(product, activeVariantId);
  const pricing = getEffectivePrice(product);
  const hasPromo =
    pricing.isOnSale && unitPrice < pricing.originalPrice;
  const outOfStock = availableStock <= 0;
  const lowStock = !outOfStock && availableStock <= product.lowStockThreshold;
  const pixPrice =
    storeSettings.pixDiscountPercent > 0
      ? unitPrice * (1 - storeSettings.pixDiscountPercent / 100)
      : null;

  const fav = hydrated && isFavorite(product.id);

  const productReviews = reviews.filter(
    (r) => r.productId === product.id && r.status === 'aprovada'
  );
  const avgRating =
    productReviews.length > 0
      ? productReviews.reduce((acc, r) => acc + r.rating, 0) /
        productReviews.length
      : 0;

  // Verifica se a cliente logada tem pedido entregue contendo este produto
  const hasDeliveredPurchase = Boolean(
    customerSession &&
      orders.some(
        (order) =>
          order.status === 'entregue' &&
          digitsOnly(order.customerWhatsapp) ===
            digitsOnly(customerSession.whatsapp) &&
          order.items.some((item) => item.productId === product.id)
      )
  );

  const relatedProducts = products
    .filter((p) => p.isActive && p.id !== product.id)
    .sort(
      (a, b) =>
        Number(b.categorySlug === product.categorySlug) -
          Number(a.categorySlug === product.categorySlug) ||
        Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller))
    )
    .slice(0, 4);

  const handleAddToBag = () => {
    if (outOfStock) return;
    flyToBag({
      sourceEl: mainImageRef.current,
      imageSrc: product.imageCutout || product.imageOriginal,
      imageAlt: product.name,
      onLand: () => {
        addToCart(product.id, activeVariantId, quantity, { openDrawer: true });
      },
    });
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    const added = addToCart(product.id, activeVariantId, quantity, {
      openDrawer: false,
      silent: true,
    });
    if (added) {
      router.push('/finalizar');
    }
  };

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `${product.name} — LUMINÁ Beauty & Accessories`,
          url,
        });
        return;
      } catch {
        // Fallback para copiar link
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link do produto copiado!', 'success');
    } catch {
      showToast('Não foi possível copiar o link.', 'warning');
    }
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerSession) return;
    const trimmed = reviewComment.trim();
    if (trimmed.length < 8) {
      setReviewError('Escreva pelo menos 8 caracteres no seu comentário.');
      return;
    }
    setReviewError(null);
    addReview({
      productId: product.id,
      authorName: customerSession.fullName,
      rating,
      title: reviewTitle.trim() || undefined,
      comment: trimmed,
      isVerifiedPurchase: hasDeliveredPurchase,
      isDemo: false,
      status: 'pendente',
    });
    setReviewTitle('');
    setReviewComment('');
    setRating(5);
    setReviewSubmitted(true);
  };

  const accordions = [
    {
      id: 'descricao',
      title: 'Descrição',
      content: product.description,
    },
    {
      id: 'como_usar',
      title: 'Como usar',
      content: product.howToUse,
    },
    {
      id: 'entrega',
      title: 'Entrega e retirada',
      content: storeSettings.deliveryPolicy,
    },
    {
      id: 'cuidados',
      title: 'Cuidados e avisos',
      content:
        product.careNotes ||
        'Uso externo. Mantenha em local fresco, ao abrigo da luz direta e fora do alcance de crianças. Em caso de sensibilidade, suspenda o uso.',
    },
  ];

  return (
    <div className="bg-blush-50 pb-24 md:pb-8">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-ink-soft"
        >
          <Link href="/" className="hover:text-rose-500">
            Início
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href="/catalogo" className="hover:text-rose-500">
            Catálogo
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link
            href={`/categoria/${product.categorySlug}`}
            className="hover:text-rose-500"
          >
            {product.category}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-ink truncate max-w-[200px] sm:max-w-none">
            {product.name}
          </span>
        </nav>

        {/* Grid principal */}
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Galeria */}
          <div className="lg:col-span-6 space-y-3">
            <div
              ref={mainImageRef}
              className="lumina-card-lg group relative aspect-[4/5] w-full overflow-hidden bg-blush-100"
            >
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Ampliar imagem do produto"
                className="block h-full w-full cursor-zoom-in"
              >
                <img
                  src={currentImage.src}
                  alt={`${product.name} — ${currentImage.label}`}
                  className={cn(
                    'h-full w-full transition-transform duration-500 group-hover:scale-105',
                    currentImage.contain ? 'object-contain p-8' : 'object-cover'
                  )}
                />
              </button>

              <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-pearl/92 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-rose-gold lumina-border-rose-soft">
                {currentImage.label}
              </span>

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Abrir galeria em tela cheia"
                className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-pearl/92 text-ink shadow-sm transition-transform hover:scale-105 cursor-pointer"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {images.length > 1 && (
              <div className="flex gap-3">
                {images.map((img, idx) => (
                  <button
                    key={img.label}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={cn(
                      'relative flex h-24 w-20 flex-col items-center justify-center overflow-hidden rounded-2xl bg-blush-100 transition-all cursor-pointer',
                      activeImageIdx === idx
                        ? 'ring-2 ring-plum ring-offset-2 ring-offset-blush-50'
                        : 'opacity-75 hover:opacity-100 lumina-border-rose-soft'
                    )}
                    aria-label={`Ver ${img.label}`}
                  >
                    <img
                      src={img.src}
                      alt={img.label}
                      className={cn(
                        'h-full w-full',
                        img.contain ? 'object-contain p-2' : 'object-cover'
                      )}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Informações de compra */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-rose-gold">
                  {product.brand}
                </span>
                {product.badge && (
                  <span className="rounded-full bg-blush-200 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-plum">
                    {product.badge}
                  </span>
                )}
              </div>

              <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-semibold leading-[1.08] text-ink">
                {product.name}
              </h1>

              {/* Link âncora para avaliações */}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a
                  href="#avaliacoes"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-ink hover:text-rose-500"
                >
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          'h-3.5 w-3.5',
                          productReviews.length > 0 && i < Math.round(avgRating)
                            ? 'fill-gold-light text-rose-gold'
                            : 'text-blush-300'
                        )}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  {productReviews.length > 0 ? (
                    <span>
                      {avgRating.toFixed(1).replace('.', ',')} (
                      {productReviews.length}{' '}
                      {productReviews.length === 1 ? 'avaliação' : 'avaliações'})
                    </span>
                  ) : (
                    <span className="text-ink-soft underline">
                      Seja a primeira a avaliar
                    </span>
                  )}
                </a>
                <span className="text-xs text-ink-soft">·</span>
                <span className="text-xs font-semibold text-ink-soft">
                  {product.category}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-soft">
                {product.shortDescription}
              </p>
            </div>

            {/* Preço e estoque */}
            <div className="lumina-card p-5 space-y-2">
              {hasPromo && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-ink-soft/75 line-through whitespace-nowrap tabular-nums shrink-0">
                    De {formatBRL(pricing.originalPrice)}
                  </span>
                  <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[11px] font-extrabold text-pearl whitespace-nowrap tabular-nums shrink-0">
                    -{pricing.discountPercent}%
                  </span>
                  {pricing.promoLabel && (
                    <span className="rounded-full bg-rose-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-500 whitespace-nowrap shrink-0">
                      {pricing.promoLabel}
                    </span>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-3xl font-extrabold text-plum whitespace-nowrap tabular-nums shrink-0">
                  {formatBRL(unitPrice)}
                </span>
                {pixPrice !== null && (
                  <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success whitespace-nowrap tabular-nums shrink-0">
                    {formatBRL(pixPrice)} no Pix ({storeSettings.pixDiscountPercent}% OFF)
                  </span>
                )}
              </div>

              <p
                className={cn(
                  'text-xs font-bold',
                  outOfStock
                    ? 'text-danger'
                    : lowStock
                      ? 'text-warning'
                      : 'text-success'
                )}
              >
                {outOfStock
                  ? 'Produto esgotado no momento.'
                  : lowStock
                    ? `Últimas unidades disponíveis (${availableStock} em estoque).`
                    : `Em estoque (${availableStock} unidade${availableStock === 1 ? '' : 's'}).`}
              </p>

              <p className="text-[11px] text-ink-soft">
                Sem cobrança automática no site: o total final e a taxa de entrega
                são confirmados pela lojista no WhatsApp.
              </p>
            </div>

            {/* Seletor de variações */}
            {product.variants.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink">
                  Selecione o tom:{' '}
                  <span className="text-rose-500">
                    {product.variants.find((v) => v.id === activeVariantId)?.name ??
                      ''}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((variant) => {
                    const active = activeVariantId === variant.id;
                    const disabled = variant.stock <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setQuantity((q) => Math.min(q, Math.max(1, variant.stock)));
                        }}
                        className={cn(
                          'inline-flex min-h-[44px] items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-bold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
                          active
                            ? 'border-plum bg-plum text-pearl shadow-sm'
                            : 'border-rose-gold/25 bg-pearl text-ink hover:border-rose-500'
                        )}
                      >
                        {variant.colorHex && (
                          <span
                            className="h-4 w-4 rounded-full border border-pearl/70 shrink-0"
                            style={{ backgroundColor: variant.colorHex }}
                            aria-hidden="true"
                          />
                        )}
                        <span>{variant.name}</span>
                        <span
                          className={cn(
                            'text-[10px] font-semibold',
                            active ? 'text-blush-100' : 'text-ink-soft'
                          )}
                        >
                          ({variant.stock > 0 ? `${variant.stock} un.` : 'esgotado'})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantidade + CTAs */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex h-12 items-center rounded-full bg-pearl p-1 lumina-border-rose">
                  <button
                    type="button"
                    disabled={outOfStock || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Diminuir quantidade"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-blush-100 disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-[36px] text-center text-sm font-extrabold text-ink">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={outOfStock || quantity >= availableStock}
                    onClick={() =>
                      setQuantity((q) => Math.min(availableStock, q + 1))
                    }
                    aria-label="Aumentar quantidade"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-blush-100 disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={handleAddToBag}
                  className="lumina-sheen-btn flex h-12 flex-1 min-w-[180px] items-center justify-center gap-2 rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl transition-colors hover:bg-ink disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4 relative z-10" aria-hidden="true" />
                  <span className="relative z-10">
                    {outOfStock ? 'Esgotado' : 'Adicionar à sacola'}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={handleBuyNow}
                  className="flex h-11 flex-1 min-w-[160px] items-center justify-center rounded-full bg-blush-200 px-6 text-xs font-extrabold uppercase tracking-[0.12em] text-plum transition-colors hover:bg-blush-300 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  Pedir agora
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleFavorite(product.id);
                    setPopCount((c) => c + 1);
                  }}
                  aria-label={fav ? 'Remover dos favoritos' : 'Favoritar produto'}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-pearl text-ink lumina-border-rose hover:bg-blush-100 cursor-pointer"
                >
                  <Heart
                    key={popCount}
                    className={cn(
                      'h-4 w-4',
                      popCount > 0 && 'animate-heart-pop',
                      fav ? 'fill-rose-500 text-rose-500' : 'text-ink-soft'
                    )}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Compartilhar produto"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-pearl text-ink lumina-border-rose hover:bg-blush-100 cursor-pointer"
                >
                  <Share2 className="h-4 w-4 text-ink-soft" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Acordeões */}
            <div className="space-y-2.5 pt-2">
              {accordions.map((item) => {
                const isOpen = openAccordion === item.id;
                return (
                  <div key={item.id} className="lumina-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left cursor-pointer min-h-[52px]"
                    >
                      <span className="text-sm font-bold text-ink">
                        {item.title}
                      </span>
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 text-rose-gold transition-transform duration-200',
                          isOpen && 'rotate-180 text-rose-500'
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-rose-gold/12 px-5 pb-4 pt-3 text-sm leading-relaxed text-ink-soft">
                        {item.content}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Avaliações do produto */}
        <section
          id="avaliacoes"
          className="mt-16 scroll-mt-24 border-t border-rose-gold/15 pt-12"
        >
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
                  Opinião de quem usou
                </p>
                <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink">
                  Avaliações deste produto
                </h2>
              </div>

              {productReviews.length === 0 ? (
                <div className="lumina-card p-6 text-sm text-ink-soft">
                  Ainda não há avaliações aprovadas para este produto.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {productReviews.map((rev) => (
                    <article key={rev.id} className="lumina-card p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={cn(
                                'h-4 w-4',
                                i < rev.rating
                                  ? 'fill-gold-light text-rose-gold'
                                  : 'text-blush-300'
                              )}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {rev.isDemo && (
                            <span className="rounded-full bg-blush-100 px-2.5 py-0.5 text-[10px] font-bold text-ink-soft">
                              Exemplo do protótipo
                            </span>
                          )}
                          {rev.isVerifiedPurchase && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-0.5 text-[10px] font-bold text-success">
                              <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                              Compra verificada
                            </span>
                          )}
                        </div>
                      </div>
                      {rev.title && (
                        <h3 className="text-sm font-bold text-ink">{rev.title}</h3>
                      )}
                      <p className="text-sm leading-relaxed text-ink-soft">
                        {rev.comment}
                      </p>
                      <p className="text-[11px] font-semibold text-ink-soft/80">
                        {formatPublicAuthorName(rev.authorName)} · {formatDateBR(rev.createdAt)}
                      </p>
                      {rev.storeReply && (
                        <div className="rounded-2xl bg-blush-50 px-4 py-3 text-xs text-ink lumina-border-rose-soft">
                          <span className="font-extrabold uppercase tracking-wider text-rose-gold">
                            Resposta da LUMINÁ:{' '}
                          </span>
                          {rev.storeReply}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Formulário de avaliação */}
            <div className="lg:col-span-5">
              <div className="lumina-card p-6 space-y-4">
                <h3 className="font-serif text-2xl font-semibold text-ink">
                  Deixar uma avaliação
                </h3>

                {!hydrated ? (
                  <p className="text-xs text-ink-soft">Carregando...</p>
                ) : !customerSession ? (
                  <div className="space-y-3">
                    <p className="text-sm text-ink-soft">
                      Para manter as avaliações verdadeiras, entre na sua conta
                      simples (Nome + WhatsApp) antes de enviar seu comentário.
                    </p>
                    <Link
                      href={`/entrar?next=${encodeURIComponent(`/produto/${product.slug}#avaliacoes`)}`}
                      className="inline-flex h-11 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
                    >
                      Entrar para avaliar
                    </Link>
                  </div>
                ) : reviewSubmitted ? (
                  <div className="rounded-2xl bg-success/10 p-4 text-sm text-success">
                    <p className="font-bold">Avaliação enviada para moderação!</p>
                    <p className="mt-1 text-xs">
                      Ela aparecerá aqui assim que for aprovada no painel{' '}
                      <code>/admin</code>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setReviewSubmitted(false)}
                      className="mt-3 text-xs font-bold underline cursor-pointer"
                    >
                      Enviar outra avaliação
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-3.5">
                    <p className="text-xs text-ink-soft">
                      Avaliando como{' '}
                      <strong className="text-ink">
                        {customerSession.fullName}
                      </strong>
                      {hasDeliveredPurchase
                        ? ' · Elegível para selo Compra Verificada'
                        : ' · Cliente cadastrada'}
                    </p>

                    <div>
                      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                        Sua nota
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            aria-label={`${star} estrela${star > 1 ? 's' : ''}`}
                            className="p-1 cursor-pointer"
                          >
                            <Star
                              className={cn(
                                'h-6 w-6 transition-colors',
                                star <= rating
                                  ? 'fill-gold-light text-rose-gold'
                                  : 'text-blush-300'
                              )}
                              aria-hidden="true"
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="prod-review-title"
                        className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft"
                      >
                        Título (opcional)
                      </label>
                      <input
                        id="prod-review-title"
                        type="text"
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        placeholder="Ex: Amei a textura"
                        className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="prod-review-comment"
                        className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft"
                      >
                        Comentário
                      </label>
                      <textarea
                        id="prod-review-comment"
                        rows={3}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Conte o que achou do produto..."
                        className="w-full rounded-2xl bg-blush-50 px-4 py-3 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                      />
                    </div>

                    {reviewError && (
                      <p className="text-xs font-semibold text-danger">
                        {reviewError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="flex h-11 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
                    >
                      Enviar avaliação
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Produtos relacionados */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-rose-gold/15 pt-12">
            <div className="mb-7 flex items-end justify-between gap-4">
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-ink">
                Você também pode <em className="italic font-medium">amar</em>
              </h2>
              <Link
                href="/catalogo"
                className="text-xs font-extrabold uppercase tracking-wider text-rose-500 hover:text-plum"
              >
                Ver todos
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Barra fixa de compra no mobile */}
      <div
        className="fixed left-0 right-0 z-30 border-t border-rose-gold/15 bg-pearl/95 px-4 py-2.5 backdrop-blur-md lumina-shadow md:hidden"
        style={{ bottom: 'calc(56px + env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-gold truncate">
              {product.brand}
            </p>
            <p className="text-base font-extrabold leading-none text-plum">
              {formatBRL(unitPrice)}
            </p>
          </div>
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAddToBag}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-plum px-5 text-xs font-extrabold uppercase tracking-wider text-pearl disabled:opacity-45 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {outOfStock ? 'Esgotado' : 'Adicionar'}
          </button>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-plum/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada do produto"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Fechar visualização"
            className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-pearl text-ink hover:bg-blush-100 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIdx(
                    (prev) => (prev - 1 + images.length) % images.length
                  );
                }}
                aria-label="Foto anterior"
                className="absolute left-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-pearl/90 text-ink hover:bg-pearl cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIdx((prev) => (prev + 1) % images.length);
                }}
                aria-label="Próxima foto"
                className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-pearl/90 text-ink hover:bg-pearl cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}

          <div
            className="relative max-h-[85vh] max-w-2xl w-full overflow-hidden rounded-[28px] bg-blush-100 p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={currentImage.src}
              alt={`${product.name} — ${currentImage.label}`}
              className="mx-auto max-h-[75vh] w-auto object-contain"
            />
            <p className="mt-2 text-center text-xs font-bold uppercase tracking-wider text-ink-soft">
              {currentImage.label}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
