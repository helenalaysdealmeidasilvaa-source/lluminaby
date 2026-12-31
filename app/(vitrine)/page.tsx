'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  Instagram,
  MessageCircle,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { HeroShowcase } from '@/components/home/HeroShowcase';
import { AboutShowcase25D } from '@/components/home/AboutShowcase25D';
import { CategoriesRail } from '@/components/home/CategoriesRail';
import { NecessaireSection } from '@/components/home/NecessaireSection';
import { FaqAccordion, FaqItem } from '@/components/home/FaqAccordion';
import { ClubSection } from '@/components/home/ClubSection';
import { ProductCard } from '@/components/product/ProductCard';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn, formatDateBR, formatPublicAuthorName } from '@/lib/format';
import { getEffectivePrice } from '@/lib/pricing';

export default function HomePage() {
  const { products, reviews, storeSettings } = useLuminaStore();

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive),
    [products]
  );

  const promoProducts = useMemo(
    () => activeProducts.filter((p) => getEffectivePrice(p).isOnSale),
    [activeProducts]
  );

  const novidades = useMemo(() => {
    const flagged = activeProducts.filter((p) => p.isNew || p.badge === 'Novo');
    const source = flagged.length >= 4 ? flagged : activeProducts;
    return source.slice(0, 4);
  }, [activeProducts]);

  const maisVendidos = useMemo(() => {
    const flagged = activeProducts.filter(
      (p) => p.isBestseller || p.badge === 'Favorito'
    );
    const source = flagged.length >= 4 ? flagged : activeProducts;
    return source.slice(0, 8);
  }, [activeProducts]);

  const approvedReviews = useMemo(
    () => reviews.filter((r) => r.status === 'aprovada'),
    [reviews]
  );

  const averageRating = useMemo(() => {
    if (approvedReviews.length === 0) return 0;
    const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / approvedReviews.length;
  }, [approvedReviews]);

  const instagramHandle = storeSettings.instagram || '@llumina.beautyy';
  const instagramUrl = `https://www.instagram.com/${instagramHandle.replace(/^@/, '')}/`;

  const faqItems: FaqItem[] = useMemo(
    () => [
      {
        id: 'pedido',
        question: 'Como funciona o pedido pelo site sem cobrança online?',
        answer:
          'Você escolhe seus produtos, monta a sacola e envia sua solicitação com nome e WhatsApp. Não há cobrança automática no site: nossa equipe confere estoque, taxa de entrega e total final e entra em contato pelo WhatsApp para combinar tudo com você.',
      },
      {
        id: 'entrega',
        question: 'Como funcionam a entrega e a retirada?',
        answer: storeSettings.deliveryPolicy,
      },
      {
        id: 'pagamento',
        question: 'Quais formas de pagamento posso escolher?',
        answer:
          'Ao finalizar, você indica sua preferência entre Pix, Cartão, Dinheiro ou Combinar no WhatsApp. O pagamento só é acertado depois que confirmamos o seu pedido.',
      },
      {
        id: 'trocas',
        question: 'Qual é a política de trocas e devoluções?',
        answer: storeSettings.returnsPolicy,
      },
    ],
    [storeSettings.deliveryPolicy, storeSettings.returnsPolicy]
  );

  const differentials = [
    {
      icon: BookOpenCheck,
      title: 'Catálogo organizado',
      text: 'Fotos, variações de tom, preços e estoque sempre visíveis em um só lugar.',
    },
    {
      icon: ShoppingBag,
      title: 'Pedido pelo site',
      text: 'Monte sua sacola sem pressa e gere um código exclusivo sem cobrança automática.',
    },
    {
      icon: MessageCircle,
      title: 'Atendimento no WhatsApp',
      text: 'Nossa lojista confirma estoque, entrega e pagamento diretamente com você.',
    },
    {
      icon: BadgeCheck,
      title: 'Avaliações reais',
      text: 'Depoimentos moderados e selo de Compra Verificada para pedidos entregues.',
    },
  ];

  return (
    <div className="bg-blush-50 overflow-x-clip">
      {/* 1. Hero 2.5D */}
      <HeroShowcase />

      {/* 2. Trilho horizontal arrastável de Categorias */}
      <CategoriesRail />

      {/* 3. Faixa de Diferenciais reais do modelo */}
      <section
        aria-label="Diferenciais da LUMINÁ"
        className="border-y border-rose-gold/12 bg-blush-100/55"
      >
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {differentials.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-[20px] bg-pearl/75 p-4 lumina-border-rose-soft"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
                    <Icon className="h-5 w-5 stroke-[1.7]" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-ink">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                      {item.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3.5. Ofertas da LUMINÁ (só aparece quando houver promoção ativa) */}
      {promoProducts.length > 0 && (
        <section
          aria-labelledby="ofertas-heading"
          className="mx-auto max-w-7xl px-4 pt-12 pb-2 sm:px-6 lg:px-8"
        >
          <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-500">
                Tempo limitado
              </p>
              <h2
                id="ofertas-heading"
                className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink"
              >
                <em className="italic font-medium">Ofertas</em> da LUMINÁ
              </h2>
            </div>
            <Link
              href="/promocoes"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-rose-500 transition-colors hover:text-plum"
            >
              Ver todas as ofertas ({promoProducts.length})
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {promoProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Grade Novidades */}
      <section
        aria-labelledby="novidades-heading"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
              Recém-chegados
            </p>
            <h2
              id="novidades-heading"
              className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink"
            >
              <em className="italic font-medium">Novidades</em> da semana
            </h2>
          </div>
          <Link
            href="/catalogo?sort=novidades"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-rose-500 transition-colors hover:text-plum"
          >
            Ver todas as novidades
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {novidades.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 5. NecessaireSection ("Monte sua Nécessaire" com GSAP) */}
      <NecessaireSection />

      {/* 6. Grade Favoritos / Mais Vendidos */}
      <section
        aria-labelledby="favoritos-heading"
        className="lumina-grain mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
              Seleção especial ({activeProducts.length} produtos)
            </p>
            <h2
              id="favoritos-heading"
              className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink"
            >
              Favoritos &amp; <em className="italic font-medium">Mais Vendidos</em>
            </h2>
          </div>
          <Link
            href="/catalogo?sort=mais_vendidos"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-rose-500 transition-colors hover:text-plum"
          >
            Ver catálogo completo
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {maisVendidos.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. Bloco Feedbacks & Avaliações */}
      <section
        aria-labelledby="feedbacks-heading"
        className="border-y border-rose-gold/12 bg-blush-100/50 py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
                Quem compra, recomenda
              </p>
              <h2
                id="feedbacks-heading"
                className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink"
              >
                Feedbacks &amp; <em className="italic font-medium">Avaliações</em>
              </h2>
              {approvedReviews.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-pearl px-3 py-1.5 text-sm font-extrabold text-plum lumina-border-rose-soft">
                    <Star
                      className="h-4 w-4 fill-gold-light text-rose-gold"
                      aria-hidden="true"
                    />
                    {averageRating.toFixed(1).replace('.', ',')} / 5
                  </span>
                  <span className="text-xs font-semibold text-ink-soft">
                    Baseado em {approvedReviews.length}{' '}
                    {approvedReviews.length === 1
                      ? 'avaliação aprovada'
                      : 'avaliações aprovadas'}
                  </span>
                </div>
              )}
            </div>

            <Link
              href="/feedbacks"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-rose-500 transition-colors hover:text-plum"
            >
              Ver todas as avaliações
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {approvedReviews.length === 0 ? (
            <div className="lumina-card mx-auto max-w-2xl p-8 sm:p-10 text-center space-y-4">
              <div
                className="mx-auto flex items-center justify-center gap-1"
                aria-hidden="true"
              >
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-5 w-5 text-gold-light fill-blush-100"
                  />
                ))}
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                Ainda sem avaliações por aqui
              </h3>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-soft">
                Receba seu pedido LUMINÁ e seja a primeira a contar sua
                experiência!
              </p>
              <div className="pt-1">
                <Link
                  href="/feedbacks"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-plum px-7 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl transition-colors hover:bg-ink"
                >
                  Deixar avaliação
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {approvedReviews.slice(0, 3).map((review) => {
                const product = review.productId
                  ? products.find((p) => p.id === review.productId)
                  : null;
                return (
                  <article
                    key={review.id}
                    className="lumina-card flex flex-col p-5 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-0.5"
                        aria-label={`Nota ${review.rating} de 5`}
                      >
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={cn(
                              'h-4 w-4',
                              idx < review.rating
                                ? 'fill-gold-light text-rose-gold'
                                : 'text-blush-300'
                            )}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>

                    {review.title && (
                      <h3 className="mt-3 text-sm font-bold text-ink">
                        {review.title}
                      </h3>
                    )}
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-soft">
                      &ldquo;{review.comment}&rdquo;
                    </p>

                    <div className="mt-4 border-t border-rose-gold/12 pt-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink truncate">
                          {formatPublicAuthorName(review.authorName)}
                        </p>
                        {product && (
                          <Link
                            href={`/produto/${product.slug}`}
                            className="block truncate text-[11px] font-medium text-rose-500 hover:underline"
                          >
                            {product.name}
                          </Link>
                        )}
                      </div>
                      <div className="flex flex-col items-end shrink-0 gap-1">
                        {review.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
                            <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                            Compra verificada
                          </span>
                        )}
                        <span className="text-[10px] text-ink-soft/75">
                          {formatDateBR(review.createdAt)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 8. Chamada editorial para o Instagram */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="lumina-card-lg overflow-hidden bg-gradient-to-r from-plum via-[#582B38] to-plum px-6 py-10 text-pearl sm:px-12 sm:py-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-light/35 bg-gold-light/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-gold-light">
                <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                Comunidade LUMINÁ
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold">
                Acompanhe os detalhes no{' '}
                <em className="italic font-medium text-gold-light">Instagram</em>
              </h2>
              <p className="text-sm leading-relaxed text-blush-100/85">
                Dicas de uso, bastidores, combinações de gloss e lançamentos em{' '}
                <strong className="text-pearl">{instagramHandle}</strong>. Monte
                sua sacola por aqui e venha conversar com a gente!
              </p>
            </div>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-pearl px-7 text-xs font-extrabold uppercase tracking-[0.14em] text-plum transition-transform hover:scale-[1.02] hover:bg-blush-100"
            >
              <Instagram className="h-4 w-4 text-rose-500" aria-hidden="true" />
              Seguir {instagramHandle}
            </a>
          </div>
        </div>
      </section>

      {/* 9. Bloco Sobre a LUMINÁ com composição 2.5D */}
      <section
        aria-labelledby="sobre-heading"
        className="mx-auto max-w-7xl px-4 pb-14 pt-2 sm:px-6 lg:px-8"
      >
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 flex justify-center">
            <AboutShowcase25D />
          </div>

          <div className="lg:col-span-7 space-y-5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
              Sobre a LUMINÁ
            </p>
            <h2
              id="sobre-heading"
              className="font-serif text-3xl sm:text-5xl font-semibold leading-[1.08] text-ink"
            >
              Um toque de <em className="italic font-medium">magia</em> em cada
              detalhe
            </h2>
            <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-ink-soft">
              {storeSettings.aboutText}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/sobre"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl transition-colors hover:bg-ink"
              >
                Conhecer nossa história
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/contato"
                className="inline-flex h-11 items-center justify-center rounded-full border border-rose-gold/30 bg-pearl px-6 text-xs font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-blush-100"
              >
                Falar com a loja
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FAQ resumido em acordeão */}
      <section
        aria-labelledby="faq-heading"
        className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="mb-7 text-center">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Tire suas dúvidas
          </p>
          <h2
            id="faq-heading"
            className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink"
          >
            Perguntas <em className="italic font-medium">frequentes</em>
          </h2>
        </div>

        <FaqAccordion items={faqItems} defaultOpenId="pedido" />

        <div className="mt-6 text-center">
          <Link
            href="/ajuda/perguntas-frequentes"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-rose-500 transition-colors hover:text-plum"
          >
            Ver central de dúvidas completa
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* 11. Clube LUMINÁ */}
      <ClubSection />
    </div>
  );
}
