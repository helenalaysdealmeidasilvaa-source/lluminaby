'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Star } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn, digitsOnly, formatDateBR, formatPublicAuthorName } from '@/lib/format';

export default function FeedbacksPage() {
  const {
    hydrated,
    products,
    reviews,
    orders,
    customerSession,
    addReview,
  } = useLuminaStore();

  const [productFilter, setProductFilter] = useState<string>('todos');
  const [ratingFilter, setRatingFilter] = useState<number>(0);

  // Form
  const [formProductId, setFormProductId] = useState<string>('loja');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const approvedReviews = useMemo(
    () => reviews.filter((r) => r.status === 'aprovada'),
    [reviews]
  );

  const avgRating = useMemo(() => {
    if (approvedReviews.length === 0) return 0;
    return (
      approvedReviews.reduce((acc, r) => acc + r.rating, 0) /
      approvedReviews.length
    );
  }, [approvedReviews]);

  const distribution = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of approvedReviews) {
      const key = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[key] += 1;
    }
    return counts;
  }, [approvedReviews]);

  const filteredReviews = useMemo(() => {
    return approvedReviews.filter((r) => {
      if (productFilter === 'loja' && r.productId) return false;
      if (
        productFilter !== 'todos' &&
        productFilter !== 'loja' &&
        r.productId !== productFilter
      ) {
        return false;
      }
      if (ratingFilter > 0 && Math.round(r.rating) !== ratingFilter) {
        return false;
      }
      return true;
    });
  }, [approvedReviews, productFilter, ratingFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerSession) return;
    if (comment.trim().length < 8) {
      setFormError('Escreva pelo menos 8 caracteres no seu depoimento.');
      return;
    }
    setFormError(null);
    const chosenProductId = formProductId === 'loja' ? null : formProductId;
    const isVerified = Boolean(
      chosenProductId &&
        orders.some(
          (o) =>
            o.status === 'entregue' &&
            digitsOnly(o.customerWhatsapp) ===
              digitsOnly(customerSession.whatsapp) &&
            o.items.some((item) => item.productId === chosenProductId)
        )
    );

    addReview({
      productId: chosenProductId,
      authorName: customerSession.fullName,
      rating,
      title: title.trim() || undefined,
      comment: comment.trim(),
      isVerifiedPurchase: isVerified,
      isDemo: false,
      status: 'pendente',
    });

    setTitle('');
    setComment('');
    setRating(5);
    setSubmitted(true);
  };

  return (
    <div className="bg-blush-50 min-h-[75vh]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12 space-y-10">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Experiências reais
          </p>
          <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Feedbacks &amp; <em className="italic font-medium">Avaliações</em>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Médias e gráficos calculados apenas sobre avaliações aprovadas pela
            moderação da loja.
          </p>
        </div>

        {/* Resumo + Distribuição 1–5 estrelas */}
        {approvedReviews.length > 0 && (
          <div className="lumina-card-lg grid gap-8 p-6 sm:p-8 md:grid-cols-12 md:items-center">
            <div className="md:col-span-4 text-center md:text-left">
              <p className="text-5xl sm:text-6xl font-extrabold text-plum leading-none">
                {avgRating.toFixed(1).replace('.', ',')}
              </p>
              <div className="mt-2 flex items-center justify-center md:justify-start gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      'h-5 w-5',
                      i < Math.round(avgRating)
                        ? 'fill-gold-light text-rose-gold'
                        : 'text-blush-300'
                    )}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <p className="mt-2 text-xs font-semibold text-ink-soft">
                {approvedReviews.length}{' '}
                {approvedReviews.length === 1
                  ? 'avaliação aprovada'
                  : 'avaliações aprovadas'}
              </p>
            </div>

            <div className="md:col-span-8 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = distribution[star] ?? 0;
                const pct = (count / approvedReviews.length) * 100;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() =>
                      setRatingFilter(ratingFilter === star ? 0 : star)
                    }
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-2 py-1 text-xs transition-colors cursor-pointer',
                      ratingFilter === star ? 'bg-blush-100' : 'hover:bg-blush-50'
                    )}
                  >
                    <span className="w-10 shrink-0 text-left font-bold text-ink">
                      {star} ★
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-blush-200">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right font-bold text-ink-soft">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Lista + filtros */}
          <div className="lg:col-span-8 space-y-5">
            {approvedReviews.length === 0 ? (
              <div className="lumina-card-lg flex flex-col items-center justify-center px-6 py-12 text-center space-y-4">
                <div
                  className="flex items-center justify-center gap-1"
                  aria-hidden="true"
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="h-6 w-6 text-gold-light fill-blush-100"
                    />
                  ))}
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                  Ainda sem avaliações por aqui
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-ink-soft">
                  Receba seu pedido LUMINÁ e seja a primeira a contar sua
                  experiência!
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={productFilter}
                    onChange={(e) => setProductFilter(e.target.value)}
                    aria-label="Filtrar por produto"
                    className="min-h-[40px] max-w-full rounded-full bg-pearl px-4 py-2 text-xs leading-normal font-bold text-ink lumina-border-rose focus:outline-none cursor-pointer"
                  >
                    <option value="todos">Todos os feedbacks</option>
                    <option value="loja">Experiência geral da loja</option>
                    {products
                      .filter((p) => p.isActive)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>

                  <select
                    value={ratingFilter}
                    onChange={(e) => setRatingFilter(Number(e.target.value))}
                    aria-label="Filtrar por nota"
                    className="min-h-[40px] rounded-full bg-pearl px-4 py-2 text-xs leading-normal font-bold text-ink lumina-border-rose focus:outline-none cursor-pointer"
                  >
                    <option value={0}>Todas as notas</option>
                    <option value={5}>5 estrelas</option>
                    <option value={4}>4 estrelas</option>
                    <option value={3}>3 estrelas</option>
                    <option value={2}>2 estrelas</option>
                    <option value={1}>1 estrela</option>
                  </select>

                  {(productFilter !== 'todos' || ratingFilter > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setProductFilter('todos');
                        setRatingFilter(0);
                      }}
                      className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>

                {filteredReviews.length === 0 ? (
                  <div className="lumina-card p-8 text-center text-sm text-ink-soft">
                    Nenhuma avaliação encontrada com esses filtros.
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {filteredReviews.map((rev) => {
                      const prod = rev.productId
                        ? products.find((p) => p.id === rev.productId)
                        : null;
                      return (
                        <article
                          key={rev.id}
                          className="lumina-card flex flex-col p-5 space-y-2.5"
                        >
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
                          </div>

                          {rev.title && (
                            <h3 className="text-sm font-bold text-ink">
                              {rev.title}
                            </h3>
                          )}
                          <p className="flex-1 text-sm leading-relaxed text-ink-soft">
                            &ldquo;{rev.comment}&rdquo;
                          </p>

                          {rev.storeReply && (
                            <div className="rounded-2xl bg-blush-50 px-3.5 py-2.5 text-xs text-ink lumina-border-rose-soft">
                              <strong className="text-rose-gold">LUMINÁ:</strong>{' '}
                              {rev.storeReply}
                            </div>
                          )}

                          <div className="border-t border-rose-gold/12 pt-3 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-ink truncate">
                                {formatPublicAuthorName(rev.authorName)}
                              </p>
                              {prod ? (
                                <Link
                                  href={`/produto/${prod.slug}`}
                                  className="block truncate text-[11px] font-medium text-rose-500 hover:underline"
                                >
                                  {prod.name}
                                </Link>
                              ) : (
                                <p className="text-[11px] text-ink-soft">
                                  Avaliação da loja
                                </p>
                              )}
                            </div>
                            <div className="flex flex-col items-end shrink-0 gap-1">
                              {rev.isVerifiedPurchase && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
                                  <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                                  Compra verificada
                                </span>
                              )}
                              <span className="text-[10px] text-ink-soft/75">
                                {formatDateBR(rev.createdAt)}
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Formulário */}
          <aside className="lg:col-span-4">
            <div className="lumina-card sticky top-24 p-6 space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Enviar depoimento
              </h2>

              {!hydrated ? (
                <p className="text-xs text-ink-soft">Carregando...</p>
              ) : !customerSession ? (
                <div className="space-y-3">
                  <p className="text-sm text-ink-soft">
                    Para garantir depoimentos verdadeiros, entre com seu Nome +
                    WhatsApp antes de enviar.
                  </p>
                  <Link
                    href="/entrar?next=/feedbacks"
                    className="inline-flex h-11 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
                  >
                    Entrar para avaliar
                  </Link>
                </div>
              ) : submitted ? (
                <div className="rounded-2xl bg-success/10 p-4 text-sm text-success space-y-2">
                  <p className="font-bold">Depoimento enviado!</p>
                  <p className="text-xs">
                    Ele está aguardando moderação no painel <code>/admin</code>{' '}
                    antes de aparecer publicamente.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="text-xs font-bold underline cursor-pointer"
                  >
                    Enviar outro
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <p className="text-xs text-ink-soft">
                    Enviando como{' '}
                    <strong className="text-ink">{customerSession.fullName}</strong>
                  </p>

                  <div>
                    <label
                      htmlFor="fb-product"
                      className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft"
                    >
                      Sobre
                    </label>
                    <select
                      id="fb-product"
                      value={formProductId}
                      onChange={(e) => setFormProductId(e.target.value)}
                      className="min-h-[44px] w-full rounded-full bg-blush-50 px-4 py-2 text-xs leading-normal font-semibold text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                    >
                      <option value="loja">Experiência geral com a loja</option>
                      {products
                        .filter((p) => p.isActive)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                      Nota
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setRating(s)}
                          aria-label={`${s} estrelas`}
                          className="p-1 cursor-pointer"
                        >
                          <Star
                            className={cn(
                              'h-6 w-6',
                              s <= rating
                                ? 'fill-gold-light text-rose-gold'
                                : 'text-blush-300'
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Título (opcional)"
                    className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                  />

                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Conte como foi sua experiência..."
                    className="w-full rounded-2xl bg-blush-50 px-4 py-3 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                  />

                  {formError && (
                    <p className="text-xs font-bold text-danger">{formError}</p>
                  )}

                  <button
                    type="submit"
                    className="flex h-11 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
                  >
                    Enviar para moderação
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
