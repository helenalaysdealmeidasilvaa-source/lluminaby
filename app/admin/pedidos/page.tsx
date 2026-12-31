'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Search,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import {
  cn,
  digitsOnly,
  formatBRL,
  formatDateBR,
  normalizeText,
  ORDER_STATUS_META,
  PAYMENT_PREFERENCE_LABELS,
} from '@/lib/format';
import { Order, OrderStatus } from '@/types/lumina';

const ALL_STATUSES: OrderStatus[] = [
  'novo',
  'aguardando_contato',
  'confirmado',
  'separando',
  'pronto_retirada',
  'saiu_entrega',
  'entregue',
  'cancelado',
];

function buildWhatsAppMessage(order: Order, storeName: string): string {
  const firstName = order.customerName.trim().split(' ')[0] || 'cliente';
  const itemsLines = order.items
    .map((item) => {
      const variant = item.variantName ? ` (${item.variantName})` : '';
      return `• ${item.quantity}x ${item.productName}${variant} — ${formatBRL(item.lineTotal)}`;
    })
    .join('\n');

  const deliveryText =
    order.deliveryType === 'entrega'
      ? `Entrega${order.address ? ` (${order.address.street}, ${order.address.number} — ${order.address.neighborhood}, ${order.address.city})` : ''}`
      : 'Retirada local';

  const discountLine =
    order.discountAmount > 0
      ? `\nDesconto (${order.couponCode ?? 'cupom'}): - ${formatBRL(order.discountAmount)}`
      : '';

  return [
    `Olá, ${firstName}! Tudo bem?`,
    `Aqui é da ${storeName}. Recebemos o seu pedido *${order.code}* pelo site:`,
    '',
    itemsLines,
    '',
    `Subtotal: ${formatBRL(order.subtotal)}${discountLine}`,
    `Total estimado: *${formatBRL(order.estimatedTotal)}*`,
    `Recebimento: ${deliveryText}`,
    `Pagamento pretendido: ${PAYMENT_PREFERENCE_LABELS[order.paymentPreference]}`,
    order.notes ? `Observação: ${order.notes}` : null,
    '',
    'Podemos confirmar a disponibilidade, taxa de entrega e o fechamento?',
  ]
    .filter((line) => line !== null)
    .join('\n');
}

function AdminPedidosContent() {
  const searchParams = useSearchParams();
  const {
    hydrated,
    orders,
    storeSettings,
    updateOrderStatus,
    showToast,
  } = useLuminaStore();

  const initialFilter = searchParams.get('status') ?? 'todos';
  const initialOrderCode = searchParams.get('pedido') ?? '';

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(initialFilter);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [statusDraft, setStatusDraft] = useState<OrderStatus>('novo');

  // Modal WhatsApp
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappDraft, setWhatsappDraft] = useState('');

  useEffect(() => {
    if (!hydrated || !initialOrderCode) return;
    const match = orders.find(
      (o) => o.code.toUpperCase() === initialOrderCode.toUpperCase()
    );
    if (match) {
      setSelectedOrderId(match.id);
      setStatusDraft(match.status);
    }
  }, [hydrated, initialOrderCode, orders]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  useEffect(() => {
    if (selectedOrder) {
      setStatusDraft(selectedOrder.status);
    }
  }, [selectedOrder?.id, selectedOrder?.status]);

  const filteredOrders = useMemo(() => {
    const term = normalizeText(query);
    const termDigits = digitsOnly(query);

    return orders.filter((order) => {
      if (statusFilter === 'pendentes') {
        if (order.status !== 'novo' && order.status !== 'aguardando_contato') {
          return false;
        }
      } else if (statusFilter !== 'todos' && order.status !== statusFilter) {
        return false;
      }

      if (term) {
        const matchCode = normalizeText(order.code).includes(term);
        const matchName = normalizeText(order.customerName).includes(term);
        const matchPhone =
          termDigits.length >= 3 &&
          digitsOnly(order.customerWhatsapp).includes(termDigits);
        if (!matchCode && !matchName && !matchPhone) return false;
      }
      return true;
    });
  }, [orders, query, statusFilter]);

  const openOrderDetail = (order: Order) => {
    setSelectedOrderId(order.id);
    setStatusDraft(order.status);
    setWhatsappModalOpen(false);
  };

  const handleSaveStatus = () => {
    if (!selectedOrder) return;
    updateOrderStatus(selectedOrder.id, statusDraft);
  };

  const handleOpenWhatsAppModal = () => {
    if (!selectedOrder) return;
    setWhatsappDraft(buildWhatsAppMessage(selectedOrder, storeSettings.name));
    setWhatsappModalOpen(true);
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappDraft);
      showToast('Mensagem copiada para a área de transferência!', 'success');
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'warning');
    }
  };

  const customerWaUrl = selectedOrder
    ? (() => {
        const raw = digitsOnly(selectedOrder.customerWhatsapp);
        const phone = raw.startsWith('55') && raw.length >= 12 ? raw : `55${raw}`;
        return `https://wa.me/${phone}?text=${encodeURIComponent(whatsappDraft)}`;
      })()
    : '#';

  const storeWaNeedsConfirm =
    !storeSettings.whatsapp || storeSettings.whatsapp.includes('[CONFIRMAR]');

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl py-10 text-sm text-ink-soft">
        Carregando pedidos...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
          Atendimento &amp; separação
        </p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink">
          Gestão de Pedidos
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Alterações de status aparecem imediatamente em <strong>Meus Pedidos</strong>{' '}
          da cliente. Marcar como <strong>Entregue</strong> libera o selo{' '}
          <strong>Compra Verificada</strong>.
        </p>
      </div>

      {/* Busca e filtros */}
      <div className="lumina-card p-4 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-gold"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por código (LUM-...), nome ou WhatsApp..."
            className="h-11 w-full rounded-full bg-blush-50 pl-11 pr-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrar pedidos por status"
          className="min-h-[44px] rounded-full bg-blush-50 px-4 py-2 text-xs leading-normal font-bold text-ink lumina-border-rose focus:bg-pearl focus:outline-none cursor-pointer"
        >
          <option value="todos">Todos os status ({orders.length})</option>
          <option value="pendentes">Pendentes (Novo + Aguardando)</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      {/* Lista de pedidos */}
      {filteredOrders.length === 0 ? (
        <div className="lumina-card px-6 py-14 text-center space-y-2">
          <ShoppingBag
            className="mx-auto h-10 w-10 text-rose-gold"
            aria-hidden="true"
          />
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Nenhum pedido encontrado
          </h2>
          <p className="text-sm text-ink-soft">
            {orders.length === 0
              ? 'Assim que uma cliente finalizar uma solicitação na vitrine, ela aparecerá aqui.'
              : 'Tente alterar a busca ou o filtro de status.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            return (
              <article
                key={order.id}
                className="lumina-card p-4 sm:p-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-extrabold text-plum">
                      {order.code}
                    </span>
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider',
                        meta.badgeClass
                      )}
                    >
                      {meta.label}
                    </span>
                    <span className="text-xs text-ink-soft">
                      {formatDateBR(order.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-ink truncate">
                    {order.customerName}{' '}
                    <span className="font-medium text-ink-soft">
                      · {order.customerWhatsapp}
                    </span>
                  </p>
                  <p className="text-xs text-ink-soft">
                    {order.deliveryType === 'entrega' ? 'Entrega' : 'Retirada'} ·{' '}
                    {PAYMENT_PREFERENCE_LABELS[order.paymentPreference]} ·{' '}
                    {order.items.reduce((sum, i) => sum + i.quantity, 0)} un. ·{' '}
                    <strong className="text-plum">
                      {formatBRL(order.estimatedTotal)}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openOrderDetail(order)}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-plum px-5 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
                  >
                    Ver detalhe
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Drawer de detalhe do pedido */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhe do pedido ${selectedOrder.code}`}
        >
          <div
            className="animate-overlay-in absolute inset-0 bg-plum/35 backdrop-blur-[2px]"
            onClick={() => setSelectedOrderId(null)}
          />
          <aside className="animate-drawer-in relative flex h-full w-full max-w-[520px] flex-col bg-pearl lumina-shadow-lg">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-rose-gold/15 px-5 py-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-gold">
                  Detalhe do pedido
                </p>
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  {selectedOrder.code}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                aria-label="Fechar detalhe"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush-50 text-ink hover:bg-blush-200 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Corpo */}
            <div className="flex-1 overflow-y-auto lumina-scroll px-5 py-5 space-y-5">
              {/* Botão destaque WhatsApp (ocultado quando cliente excluiu dados via LGPD) */}
              {selectedOrder.customerWhatsapp === 'REMOVIDO' ? (
                <div className="rounded-2xl bg-blush-100 px-4 py-3 text-xs font-semibold text-ink-soft lumina-border-rose-soft">
                  Contato removido a pedido da cliente (conta excluída via LGPD).
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenWhatsAppModal}
                  className="lumina-sheen-btn flex h-12 w-full items-center justify-center gap-2 rounded-full bg-success px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:opacity-95 cursor-pointer lumina-shadow"
                >
                  <MessageCircle className="h-4 w-4 relative z-10" aria-hidden="true" />
                  <span className="relative z-10">Chamar no WhatsApp</span>
                </button>
              )}

              {/* Alterar status */}
              <div className="rounded-2xl bg-blush-50 p-4 space-y-3 lumina-border-rose-soft">
                <label
                  htmlFor="order-status-select"
                  className="block text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink"
                >
                  Alterar status do pedido
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    id="order-status-select"
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value as OrderStatus)}
                    className="min-h-[44px] flex-1 rounded-full bg-pearl px-4 py-2 text-xs leading-normal font-bold text-ink lumina-border-rose focus:outline-none cursor-pointer"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleSaveStatus}
                    className="h-11 rounded-full bg-plum px-5 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
                  >
                    Salvar status
                  </button>
                </div>
                <p className="text-[11px] text-ink-soft">
                  Ao marcar como <strong>Entregue</strong>, a cliente ganha o
                  selo <strong>Compra Verificada</strong> para avaliar os itens.
                </p>
              </div>

              {/* Cliente */}
              <div className="rounded-2xl border border-rose-gold/15 p-4 space-y-1.5 text-sm">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-gold">
                  Cliente
                </p>
                <p className="font-bold text-ink">{selectedOrder.customerName}</p>
                <p className="text-xs text-ink-soft">
                  WhatsApp: <strong className="text-ink">{selectedOrder.customerWhatsapp}</strong>
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] font-bold text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {selectedOrder.whatsappConsent
                    ? 'Autorizou contato no WhatsApp sobre este pedido'
                    : 'Sem registro de consentimento'}
                </p>
              </div>

              {/* Recebimento e Pagamento */}
              <div className="rounded-2xl border border-rose-gold/15 p-4 space-y-2 text-xs text-ink-soft">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-gold">
                  {selectedOrder.deliveryType === 'entrega' ? (
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Recebimento &amp; Pagamento pretendido
                </div>
                <p className="text-sm font-bold text-ink">
                  {selectedOrder.deliveryType === 'entrega'
                    ? 'Entrega local'
                    : 'Retirada local'}
                  {' · '}
                  {PAYMENT_PREFERENCE_LABELS[selectedOrder.paymentPreference]}
                </p>
                {selectedOrder.deliveryType === 'entrega' && selectedOrder.address && (
                  <p className="leading-relaxed">
                    {selectedOrder.address.street}, {selectedOrder.address.number}
                    {selectedOrder.address.complement
                      ? ` · ${selectedOrder.address.complement}`
                      : ''}{' '}
                    — {selectedOrder.address.neighborhood},{' '}
                    {selectedOrder.address.city}
                    {selectedOrder.address.reference
                      ? ` (Ref: ${selectedOrder.address.reference})`
                      : ''}
                    {selectedOrder.address.bestTime
                      ? ` · Melhor horário: ${selectedOrder.address.bestTime}`
                      : ''}
                  </p>
                )}
                {selectedOrder.notes && (
                  <p className="rounded-xl bg-blush-50 px-3 py-2 text-ink">
                    <strong>Observação:</strong> {selectedOrder.notes}
                  </p>
                )}
              </div>

              {/* Itens */}
              <div className="space-y-3">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-rose-gold">
                  Itens do pedido
                </p>
                <ul className="space-y-2.5">
                  {selectedOrder.items.map((item, idx) => (
                    <li
                      key={`${item.productId}-${item.variantId ?? idx}`}
                      className="flex items-center gap-3 rounded-2xl bg-blush-50/70 p-2.5 lumina-border-rose-soft"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-14 w-12 rounded-xl object-cover bg-blush-100 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-ink truncate">
                          {item.productName}
                        </p>
                        <p className="text-[11px] text-ink-soft">
                          {item.quantity}x {formatBRL(item.unitPrice)}
                          {item.variantName ? ` · Tom: ${item.variantName}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-plum shrink-0">
                        {formatBRL(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-1.5 border-t border-rose-gold/15 pt-3 text-sm">
                  <div className="flex justify-between text-ink-soft">
                    <span>Subtotal</span>
                    <span className="font-bold text-ink">
                      {formatBRL(selectedOrder.subtotal)}
                    </span>
                  </div>
                  {selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-success">
                      <span>Desconto ({selectedOrder.couponCode})</span>
                      <span className="font-bold">
                        - {formatBRL(selectedOrder.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-ink-soft">
                    <span>Taxa de entrega registrada</span>
                    <span>{formatBRL(selectedOrder.deliveryFee)}</span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-rose-gold/12 pt-2">
                    <span className="font-bold text-ink">Total estimado</span>
                    <span className="text-xl font-extrabold text-plum">
                      {formatBRL(selectedOrder.estimatedTotal)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Modal prévia editável da mensagem do WhatsApp */}
      {whatsappModalOpen && selectedOrder && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-plum/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Prévia da mensagem do WhatsApp"
        >
          <div className="lumina-card-lg w-full max-w-lg p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-2xl font-semibold text-ink">
                Mensagem para {selectedOrder.customerName.split(' ')[0]}
              </h3>
              <button
                type="button"
                onClick={() => setWhatsappModalOpen(false)}
                aria-label="Fechar prévia"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-blush-50 text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {storeWaNeedsConfirm && (
              <p className="rounded-2xl bg-warning/10 px-3.5 py-2.5 text-xs text-warning border border-warning/25">
                O WhatsApp oficial da loja ainda está como{' '}
                <strong>[CONFIRMAR]</strong> nas Configurações. Mesmo assim, você
                pode abrir a conversa diretamente para o número da cliente (
                <strong>{selectedOrder.customerWhatsapp}</strong>).
              </p>
            )}

            <textarea
              rows={9}
              value={whatsappDraft}
              onChange={(e) => setWhatsappDraft(e.target.value)}
              className="w-full rounded-2xl bg-blush-50 p-3.5 text-xs sm:text-sm leading-relaxed text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
            />

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex h-11 flex-1 min-w-[140px] items-center justify-center gap-2 rounded-full bg-blush-100 px-4 text-xs font-bold text-ink hover:bg-blush-200 cursor-pointer"
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copiar mensagem
              </button>
              <a
                href={customerWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 flex-1 min-w-[170px] items-center justify-center gap-2 rounded-full bg-success px-4 text-xs font-extrabold uppercase tracking-wider text-pearl hover:opacity-95"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Abrir no WhatsApp (wa.me)
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPedidosPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl py-10 text-sm text-ink-soft">
          Carregando pedidos...
        </div>
      }
    >
      <AdminPedidosContent />
    </Suspense>
  );
}
