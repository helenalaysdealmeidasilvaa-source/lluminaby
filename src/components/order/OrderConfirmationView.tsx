'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import {
  formatBRL,
  formatDateBR,
  ORDER_STATUS_META,
  PAYMENT_PREFERENCE_LABELS,
} from '@/lib/format';

export function OrderConfirmationView({ codigo }: { codigo: string }) {
  const { hydrated, orders, customerSession } = useLuminaStore();

  const order = useMemo(
    () =>
      orders.find(
        (o) => o.code.toUpperCase() === decodeURIComponent(codigo).toUpperCase()
      ) ?? null,
    [orders, codigo]
  );

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-ink-soft">
        Carregando confirmação do pedido...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-blush-50 min-h-[70vh] px-4 py-20">
        <div className="lumina-card mx-auto max-w-xl p-10 text-center">
          <ShoppingBag
            className="mx-auto h-12 w-12 text-rose-gold mb-4"
            aria-hidden="true"
          />
          <h1 className="font-serif text-3xl font-semibold text-ink">
            Pedido não encontrado
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            Não encontramos o código <strong>{codigo}</strong> neste navegador.
            Se você enviou o pedido em outro aparelho, confira na sua conta.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/minha-conta"
              className="inline-flex h-11 items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
            >
              Minha conta
            </Link>
            <Link
              href="/catalogo"
              className="inline-flex h-11 items-center justify-center rounded-full border border-rose-gold/30 bg-pearl px-6 text-xs font-bold uppercase tracking-wider text-ink hover:bg-blush-100"
            >
              Voltar ao catálogo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const statusMeta = ORDER_STATUS_META[order.status];
  const loginHref = `/entrar?nome=${encodeURIComponent(order.customerName)}&whatsapp=${encodeURIComponent(order.customerWhatsapp)}&next=${encodeURIComponent('/minha-conta')}`;

  return (
    <div className="bg-blush-50 min-h-[75vh] px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="lumina-card-lg p-6 sm:p-10 text-center">
          <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-success/12 text-success">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </span>

          <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Solicitação recebida
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-5xl font-semibold text-ink">
            Pedido <span className="font-sans font-extrabold text-plum">{order.code}</span>
          </h1>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider ${statusMeta.badgeClass}`}
            >
              {statusMeta.customerLabel}
            </span>
            <span className="text-xs font-semibold text-ink-soft">
              {formatDateBR(order.createdAt)}
            </span>
          </div>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-soft">
            Obrigada, <strong className="text-ink">{order.customerName}</strong>!
            Seu pedido foi registrado no sistema da LUMINÁ. Não houve nenhuma
            cobrança automática.
          </p>
        </div>

        {/* Próximos passos */}
        <div className="lumina-card p-6 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Próximos passos
          </h2>
          <ol className="space-y-3 text-sm text-ink-soft">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blush-200 text-xs font-extrabold text-plum">
                1
              </span>
              <span>
                Nossa lojista recebe o resumo completo do seu pedido no painel
                com todos os itens e variações.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blush-200 text-xs font-extrabold text-plum">
                2
              </span>
              <span>
                Conferimos disponibilidade em estoque, taxa de{' '}
                {order.deliveryType === 'entrega' ? 'entrega' : 'retirada'} e o
                valor total final.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blush-200 text-xs font-extrabold text-plum">
                3
              </span>
              <span>
                Chamamos você no WhatsApp{' '}
                <strong className="text-ink">{order.customerWhatsapp}</strong>{' '}
                para confirmar e combinar o pagamento (
                {PAYMENT_PREFERENCE_LABELS[order.paymentPreference]}).
              </span>
            </li>
          </ol>
        </div>

        {/* Resumo dos itens */}
        <div className="lumina-card p-6 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Resumo dos itens
          </h2>
          <ul className="divide-y divide-rose-gold/12">
            {order.items.map((item, idx) => (
              <li
                key={`${item.productId}-${item.variantId ?? idx}`}
                className="flex items-center gap-3 py-3"
              >
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                  className="h-14 w-12 rounded-xl object-cover bg-blush-100 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink truncate">
                    {item.productName}
                  </p>
                  <p className="text-xs text-ink-soft">
                    {item.quantity}x {formatBRL(item.unitPrice)}
                    {item.variantName ? ` · Tom: ${item.variantName}` : ''}
                  </p>
                </div>
                <span className="text-sm font-extrabold text-plum shrink-0">
                  {formatBRL(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-1.5 border-t border-rose-gold/12 pt-4 text-sm">
            <div className="flex justify-between text-ink-soft">
              <span>Subtotal</span>
              <span className="font-bold text-ink">
                {formatBRL(order.subtotal)}
              </span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-success">
                <span>Desconto ({order.couponCode})</span>
                <span className="font-bold">
                  - {formatBRL(order.discountAmount)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-xs text-ink-soft">
              <span>Recebimento</span>
              <span>
                {order.deliveryType === 'entrega'
                  ? 'Entrega (taxa confirmada pela loja)'
                  : 'Retirada local'}
              </span>
            </div>
            <div className="flex items-baseline justify-between border-t border-rose-gold/12 pt-3">
              <span className="font-bold text-ink">Total estimado</span>
              <span className="text-2xl font-extrabold text-plum">
                {formatBRL(order.estimatedTotal)}
              </span>
            </div>
          </div>

          {order.notes && (
            <p className="rounded-2xl bg-blush-50 px-4 py-3 text-xs text-ink-soft">
              <strong className="text-ink">Observação:</strong> {order.notes}
            </p>
          )}
        </div>

        {/* Oferta de conta simples */}
        <div className="lumina-card bg-gradient-to-br from-blush-100 via-pearl to-blush-200/50 p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-gold">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Acompanhe em tempo real
            </p>
            <h3 className="font-serif text-2xl font-semibold text-ink">
              {customerSession
                ? 'Veja o andamento na sua conta'
                : 'Acompanhe este pedido com seu WhatsApp'}
            </h3>
            <p className="text-xs text-ink-soft max-w-md">
              {customerSession
                ? 'Sempre que a lojista atualizar o status do seu pedido, ele aparecerá em Meus Pedidos.'
                : 'Entre usando o mesmo Nome + WhatsApp deste pedido para acompanhar o status e avaliar seus produtos depois.'}
            </p>
          </div>
          <Link
            href={customerSession ? '/minha-conta' : loginHref}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
          >
            {customerSession ? (
              <>
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                Ir para minha conta
              </>
            ) : (
              <>
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Entrar com meu WhatsApp
              </>
            )}
          </Link>
        </div>

        <div className="text-center">
          <Link
            href="/catalogo"
            className="text-xs font-extrabold uppercase tracking-wider text-rose-500 hover:text-plum"
          >
            Continuar explorando a loja
          </Link>
        </div>
      </div>
    </div>
  );
}
