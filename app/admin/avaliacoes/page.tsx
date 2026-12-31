'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Check,
  MessageSquareReply,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn, formatDateBR } from '@/lib/format';
import { ReviewStatus } from '@/types/lumina';

export default function AdminAvaliacoesPage() {
  const {
    hydrated,
    reviews,
    products,
    updateReviewStatus,
    replyToReview,
    deleteReview,
  } = useLuminaStore();

  const [tab, setTab] = useState<ReviewStatus>('pendente');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  const counts = useMemo(
    () => ({
      pendente: reviews.filter((r) => r.status === 'pendente').length,
      aprovada: reviews.filter((r) => r.status === 'aprovada').length,
      recusada: reviews.filter((r) => r.status === 'recusada').length,
    }),
    [reviews]
  );

  const visibleReviews = useMemo(
    () => reviews.filter((r) => r.status === tab),
    [reviews, tab]
  );

  const handleStartReply = (reviewId: string, currentReply?: string | null) => {
    setReplyingId(reviewId);
    setReplyDraft(currentReply ?? '');
  };

  const handleSaveReply = (reviewId: string) => {
    replyToReview(reviewId, replyDraft);
    setReplyingId(null);
    setReplyDraft('');
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl py-10 text-sm text-ink-soft">
        Carregando avaliações...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
          Curadoria e confiança
        </p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink">
          Moderação de Avaliações
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Aprove, recuse ou responda como <strong>LUMINÁ</strong>. Apenas
          avaliações aprovadas aparecem na vitrine e entram na nota média.
        </p>
      </div>

      {/* Abas */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'pendente', label: 'Pendentes' },
            { id: 'aprovada', label: 'Aprovadas' },
            { id: 'recusada', label: 'Recusadas' },
          ] as Array<{ id: ReviewStatus; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer',
              tab === item.id
                ? 'bg-plum text-pearl'
                : 'bg-pearl text-ink-soft lumina-border-rose-soft hover:bg-blush-100 hover:text-ink'
            )}
          >
            <span>{item.label}</span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10px]',
                tab === item.id
                  ? 'bg-pearl/20 text-pearl'
                  : 'bg-blush-100 text-rose-gold'
              )}
            >
              {counts[item.id]}
            </span>
          </button>
        ))}
      </div>

      {/* Lista */}
      {visibleReviews.length === 0 ? (
        <div className="lumina-card p-10 text-center text-sm text-ink-soft">
          Nenhuma avaliação na aba{' '}
          <strong>
            {tab === 'pendente'
              ? 'Pendentes'
              : tab === 'aprovada'
                ? 'Aprovadas'
                : 'Recusadas'}
          </strong>
          .
        </div>
      ) : (
        <div className="space-y-4">
          {visibleReviews.map((rev) => {
            const product = rev.productId
              ? products.find((p) => p.id === rev.productId)
              : null;

            return (
              <article key={rev.id} className="lumina-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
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
                    <span className="text-sm font-bold text-ink">
                      {rev.authorName}
                    </span>
                    <span className="text-xs text-ink-soft">
                      · {formatDateBR(rev.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {rev.isDemo && (
                      <span className="rounded-full bg-blush-100 px-2.5 py-0.5 text-[10px] font-bold text-ink-soft lumina-border-rose-soft">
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

                <p className="text-xs font-semibold text-rose-500">
                  {product ? (
                    <Link
                      href={`/produto/${product.slug}`}
                      className="hover:underline"
                    >
                      Produto: {product.name}
                    </Link>
                  ) : (
                    'Avaliação geral da loja'
                  )}
                </p>

                {rev.title && (
                  <h3 className="text-sm font-bold text-ink">{rev.title}</h3>
                )}
                <p className="text-sm leading-relaxed text-ink-soft">
                  &ldquo;{rev.comment}&rdquo;
                </p>

                {rev.storeReply && replyingId !== rev.id && (
                  <div className="rounded-2xl bg-blush-50 px-4 py-3 text-xs text-ink lumina-border-rose-soft">
                    <strong className="uppercase tracking-wider text-rose-gold">
                      Resposta da LUMINÁ:{' '}
                    </strong>
                    {rev.storeReply}
                  </div>
                )}

                {replyingId === rev.id && (
                  <div className="space-y-2 rounded-2xl bg-blush-50 p-3.5 lumina-border-rose-soft">
                    <textarea
                      rows={2}
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Escreva a resposta pública da LUMINÁ..."
                      className="w-full rounded-xl bg-pearl p-3 text-xs sm:text-sm text-ink lumina-border-rose focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveReply(rev.id)}
                        className="rounded-full bg-plum px-4 py-1.5 text-xs font-bold text-pearl hover:bg-ink cursor-pointer"
                      >
                        Salvar resposta
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyingId(null)}
                        className="rounded-full border border-rose-gold/25 px-4 py-1.5 text-xs font-bold text-ink-soft hover:bg-pearl cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {/* Ações */}
                <div className="flex flex-wrap items-center gap-2 border-t border-rose-gold/12 pt-3">
                  {rev.status !== 'aprovada' && (
                    <button
                      type="button"
                      onClick={() => updateReviewStatus(rev.id, 'aprovada')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-success/12 px-4 text-xs font-bold text-success hover:bg-success hover:text-pearl transition-colors cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Aprovar
                    </button>
                  )}
                  {rev.status !== 'recusada' && (
                    <button
                      type="button"
                      onClick={() => updateReviewStatus(rev.id, 'recusada')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-danger/10 px-4 text-xs font-bold text-danger hover:bg-danger hover:text-pearl transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Recusar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleStartReply(rev.id, rev.storeReply)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-blush-100 px-4 text-xs font-bold text-ink hover:bg-blush-200 cursor-pointer"
                  >
                    <MessageSquareReply className="h-3.5 w-3.5" aria-hidden="true" />
                    {rev.storeReply ? 'Editar resposta' : 'Responder como LUMINÁ'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm('Remover permanentemente esta avaliação?')
                      ) {
                        deleteReview(rev.id);
                      }
                    }}
                    aria-label="Excluir avaliação"
                    className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-blush-100 hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
