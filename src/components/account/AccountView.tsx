'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Download,
  Heart,
  LogOut,
  Package,
  RefreshCw,
  ShieldAlert,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { ProductCard } from '@/components/product/ProductCard';
import {
  cn,
  digitsOnly,
  formatBRL,
  formatDateBR,
  normalizeText,
  ORDER_STATUS_META,
  PAYMENT_PREFERENCE_LABELS,
} from '@/lib/format';
import { Order } from '@/types/lumina';

export type AccountTab = 'pedidos' | 'favoritos' | 'avaliacoes' | 'dados';

interface AccountViewProps {
  initialTab?: AccountTab;
}

export function AccountView({ initialTab = 'pedidos' }: AccountViewProps) {
  const {
    hydrated,
    products,
    favorites,
    orders,
    reviews,
    customerSession,
    updateCustomerSession,
    logoutCustomer,
    anonymizeAndDeleteCustomerData,
    addToCart,
    setCartDrawerOpen,
    addReview,
    showToast,
  } = useLuminaStore();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [accountDeletedNotice, setAccountDeletedNotice] = useState<string | null>(null);

  const [tab, setTab] = useState<AccountTab>(initialTab);
  const [nameDraft, setNameDraft] = useState(customerSession?.fullName ?? '');
  const [evaluatingItem, setEvaluatingItem] = useState<{
    productId: string;
    productName: string;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revError, setRevError] = useState<string | null>(null);

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  React.useEffect(() => {
    if (customerSession) setNameDraft(customerSession.fullName);
  }, [customerSession]);

  const favoriteProducts = useMemo(
    () => products.filter((p) => p.isActive && favorites.includes(p.id)),
    [products, favorites]
  );

  const customerOrders = useMemo(() => {
    if (!customerSession) return [];
    const targetDigits = digitsOnly(customerSession.whatsapp);
    return orders.filter(
      (o) => digitsOnly(o.customerWhatsapp) === targetDigits
    );
  }, [orders, customerSession]);

  const customerReviews = useMemo(() => {
    if (!customerSession) return [];
    const targetName = normalizeText(customerSession.fullName);
    return reviews.filter(
      (r) => !r.isDemo && normalizeText(r.authorName) === targetName
    );
  }, [reviews, customerSession]);

  // Itens de pedidos entregues elegíveis para Compra Verificada
  const eligibleDeliveredItems = useMemo(() => {
    const map = new Map<string, { productId: string; productName: string; imageUrl: string; orderCode: string }>();
    for (const order of customerOrders) {
      if (order.status !== 'entregue') continue;
      for (const item of order.items) {
        if (map.has(item.productId)) continue;
        const alreadyReviewed = customerReviews.some(
          (r) => r.productId === item.productId
        );
        if (!alreadyReviewed) {
          map.set(item.productId, {
            productId: item.productId,
            productName: item.productName,
            imageUrl: item.imageUrl,
            orderCode: order.code,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [customerOrders, customerReviews]);

  const handleRepeatOrder = (order: Order) => {
    let addedCount = 0;
    for (const item of order.items) {
      const ok = addToCart(item.productId, item.variantId, item.quantity, {
        openDrawer: false,
        silent: true,
      });
      if (ok) addedCount += 1;
    }
    if (addedCount > 0) {
      showToast(`${addedCount} item(ns) adicionado(s) novamente à sacola!`, 'success');
      setCartDrawerOpen(true);
    } else {
      showToast('Os itens deste pedido estão indisponíveis no momento.', 'warning');
    }
  };

  const handleSubmitVerifiedReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerSession || !evaluatingItem) return;
    if (revComment.trim().length < 8) {
      setRevError('Escreva pelo menos 8 caracteres.');
      return;
    }
    setRevError(null);
    addReview({
      productId: evaluatingItem.productId,
      authorName: customerSession.fullName,
      rating,
      title: revTitle.trim() || undefined,
      comment: revComment.trim(),
      isVerifiedPurchase: true,
      isDemo: false,
      status: 'pendente',
    });
    setEvaluatingItem(null);
    setRating(5);
    setRevTitle('');
    setRevComment('');
  };

  const handleSaveData = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameDraft.trim().length < 2) {
      showToast('O nome precisa ter pelo menos 2 caracteres.', 'warning');
      return;
    }
    updateCustomerSession({ fullName: nameDraft.trim() });
    showToast('Seus dados foram atualizados!', 'success');
  };

  const handleExportMyData = async () => {
    if (!customerSession) return;
    let payload: Record<string, unknown> | null = null;
    try {
      const res = await fetch('/api/account/export', { method: 'POST' });
      if (res.ok) {
        const json = (await res.json()) as {
          mode?: string;
          exportedAt?: string;
          data?: Record<string, unknown>;
        };
        if (json.mode === 'supabase' && json.data) {
          payload = {
            exportedAt: json.exportedAt ?? new Date().toISOString(),
            source: 'LUMINÁ Beauty & Accessories (LGPD)',
            ...json.data,
          };
        }
      }
    } catch {
      // Prossegue com exportação local no modo demo
    }

    if (!payload) {
      const addresses = customerOrders
        .filter((o) => o.deliveryType === 'entrega' && o.address)
        .map((o) => ({
          orderCode: o.code,
          ...o.address,
        }));

      payload = {
        exportedAt: new Date().toISOString(),
        source: 'LUMINÁ Beauty & Accessories (LGPD)',
        profile: {
          fullName: customerSession.fullName,
          whatsapp: customerSession.whatsapp,
          verified: customerSession.verified,
          marketingOptIn: customerSession.marketingOptIn,
        },
        addresses,
        favorites: favoriteProducts.map((p) => ({
          id: p.id,
          name: p.name,
          brand: p.brand,
          slug: p.slug,
        })),
        orders: customerOrders.map((o) => ({
          code: o.code,
          status: o.status,
          createdAt: o.createdAt,
          deliveryType: o.deliveryType,
          address: o.address ?? null,
          paymentPreference: o.paymentPreference,
          subtotal: o.subtotal,
          discountAmount: o.discountAmount,
          estimatedTotal: o.estimatedTotal,
          notes: o.notes ?? null,
          items: o.items,
        })),
        reviews: customerReviews.map((r) => ({
          productId: r.productId ?? null,
          rating: r.rating,
          title: r.title ?? null,
          comment: r.comment,
          status: r.status,
          isVerifiedPurchase: r.isVerifiedPurchase,
          createdAt: r.createdAt,
        })),
      };
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'meus-dados-lumina.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Arquivo meus-dados-lumina.json baixado!', 'success');
  };

  const handleConfirmDeleteAccount = async () => {
    if (deleteConfirmText.trim() !== 'EXCLUIR') {
      setDeleteError('Digite exatamente EXCLUIR em letras maiúsculas.');
      return;
    }
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: 'EXCLUIR' }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setDeleteError(data.error || 'Não foi possível concluir a exclusão.');
        return;
      }
      const { ordersAnonymized } = anonymizeAndDeleteCustomerData();
      setDeleteModalOpen(false);
      setDeleteConfirmText('');
      setAccountDeletedNotice(
        ordersAnonymized > 0
          ? `Sua conta foi excluída e ${ordersAnonymized} pedido(s) antigo(s) foram anonimizados (nome substituído por "Conta excluída (LGPD)", sem telefone nem endereço).`
          : 'Sua conta e seus dados pessoais foram excluídos com sucesso.'
      );
    } catch {
      setDeleteError('Falha ao processar exclusão. Tente novamente.');
    } finally {
      setDeletingAccount(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-sm text-ink-soft">
        Carregando sua conta...
      </div>
    );
  }

  // Visitante não logada
  if (!customerSession) {
    return (
      <div className="bg-blush-50 min-h-[70vh] px-4 py-12">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="lumina-card-lg mx-auto max-w-xl p-8 sm:p-10 text-center space-y-4">
            <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
              <User className="h-7 w-7" aria-hidden="true" />
            </span>
            {accountDeletedNotice && (
              <div className="rounded-2xl bg-success/10 px-4 py-3 text-xs sm:text-sm font-semibold text-success">
                {accountDeletedNotice}
              </div>
            )}
            <h1 className="font-serif text-4xl font-semibold text-ink">
              Minha Conta
            </h1>
            <p className="text-sm text-ink-soft">
              Entre com seu WhatsApp + PIN de 6 dígitos para acompanhar seus
              pedidos em tempo real, gerenciar favoritos e avaliar produtos.
            </p>
            <Link
              href={`/entrar?next=${encodeURIComponent(
                tab === 'favoritos' ? '/minha-conta/favoritos' : '/minha-conta'
              )}`}
              className="inline-flex h-12 items-center justify-center rounded-full bg-plum px-8 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink"
            >
              Entrar agora
            </Link>
          </div>

          {tab === 'favoritos' && favoriteProducts.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-serif text-3xl font-semibold text-ink">
                Favoritos salvos neste navegador ({favoriteProducts.length})
              </h2>
              <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {favoriteProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const tabs: Array<{
    id: AccountTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'pedidos', label: 'Meus Pedidos', icon: Package, count: customerOrders.length },
    { id: 'favoritos', label: 'Favoritos', icon: Heart, count: favoriteProducts.length },
    {
      id: 'avaliacoes',
      label: 'Minhas Avaliações',
      icon: Star,
      count: customerReviews.length + eligibleDeliveredItems.length,
    },
    { id: 'dados', label: 'Meus Dados', icon: User },
  ];

  return (
    <div className="bg-blush-50 min-h-[75vh]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12 space-y-8">
        {/* Topo */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
              Área da cliente
            </p>
            <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-ink">
              Olá, <em className="italic font-medium">{customerSession.fullName.split(' ')[0]}</em>
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              WhatsApp verificado: <strong className="text-ink">{customerSession.whatsapp}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={logoutCustomer}
            className="inline-flex h-10 self-start sm:self-auto items-center gap-2 rounded-full border border-rose-gold/30 bg-pearl px-4 text-xs font-bold text-ink-soft hover:bg-blush-100 hover:text-danger cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sair da conta
          </button>
        </div>

        {/* Navegação de abas */}
        <div
          role="tablist"
          aria-label="Seções da conta"
          className="lumina-scroll flex gap-2 overflow-x-auto pb-1"
        >
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer',
                  active
                    ? 'bg-plum text-pearl'
                    : 'bg-pearl text-ink-soft lumina-border-rose-soft hover:bg-blush-100 hover:text-ink'
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px]',
                      active ? 'bg-pearl/20 text-pearl' : 'bg-blush-100 text-rose-gold'
                    )}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Aba Meus Pedidos */}
        {tab === 'pedidos' && (
          <div className="space-y-4">
            {customerOrders.length === 0 ? (
              <div className="lumina-card p-10 text-center space-y-3">
                <Package className="mx-auto h-10 w-10 text-rose-gold" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Você ainda não enviou pedidos
                </h2>
                <p className="text-sm text-ink-soft">
                  Quando você finalizar uma solicitação com o WhatsApp{' '}
                  <strong>{customerSession.whatsapp}</strong>, ela aparecerá aqui.
                </p>
                <Link
                  href="/catalogo"
                  className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
                >
                  Explorar catálogo
                </Link>
              </div>
            ) : (
              customerOrders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status];
                return (
                  <article key={order.id} className="lumina-card p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-gold/12 pb-3">
                      <div>
                        <p className="text-sm font-extrabold text-plum">{order.code}</p>
                        <p className="text-xs text-ink-soft">
                          {formatDateBR(order.createdAt)} ·{' '}
                          {order.deliveryType === 'entrega' ? 'Entrega' : 'Retirada'} ·{' '}
                          {PAYMENT_PREFERENCE_LABELS[order.paymentPreference]}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider',
                          statusMeta.badgeClass
                        )}
                      >
                        {statusMeta.customerLabel}
                      </span>
                    </div>

                    <ul className="space-y-2">
                      {order.items.map((item, idx) => (
                        <li
                          key={`${item.productId}-${item.variantId ?? idx}`}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={item.imageUrl}
                              alt={item.productName}
                              className="h-12 w-10 rounded-lg object-cover bg-blush-100 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-ink truncate">
                                {item.quantity}x {item.productName}
                              </p>
                              {item.variantName && (
                                <p className="text-[11px] text-ink-soft">
                                  Tom: {item.variantName}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="font-bold text-plum shrink-0">
                            {formatBRL(item.lineTotal)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rose-gold/12 pt-3">
                      <p className="text-sm font-bold text-ink">
                        Total estimado:{' '}
                        <span className="text-base font-extrabold text-plum">
                          {formatBRL(order.estimatedTotal)}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/pedido/${encodeURIComponent(order.code)}/confirmacao`}
                          className="inline-flex h-10 items-center justify-center rounded-full border border-rose-gold/25 bg-pearl px-4 text-xs font-bold text-ink hover:bg-blush-50"
                        >
                          Ver detalhes
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleRepeatOrder(order)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-blush-200 px-4 text-xs font-bold text-plum hover:bg-blush-300 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          Repetir pedido
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* Aba Favoritos */}
        {tab === 'favoritos' && (
          <div>
            {favoriteProducts.length === 0 ? (
              <div className="lumina-card p-10 text-center space-y-3">
                <Heart className="mx-auto h-10 w-10 text-rose-gold" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Nenhum favorito salvo ainda
                </h2>
                <p className="text-sm text-ink-soft">
                  Toque no coração nos produtos que você mais gostar para
                  guardá-los aqui.
                </p>
                <Link
                  href="/catalogo"
                  className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
                >
                  Ver catálogo
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {favoriteProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Aba Minhas Avaliações */}
        {tab === 'avaliacoes' && (
          <div className="space-y-8">
            {/* Elegíveis para Compra Verificada */}
            <section className="space-y-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                Itens entregues prontos para avaliar
              </h2>
              {eligibleDeliveredItems.length === 0 ? (
                <p className="lumina-card p-5 text-sm text-ink-soft">
                  Quando um pedido seu for marcado como <strong>Entregue</strong>{' '}
                  no painel da loja, os produtos aparecerão aqui para ganhar o
                  selo <strong>Compra Verificada</strong>.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {eligibleDeliveredItems.map((item) => (
                    <div
                      key={item.productId}
                      className="lumina-card flex items-center justify-between gap-3 p-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          className="h-14 w-12 rounded-xl object-cover bg-blush-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ink truncate">
                            {item.productName}
                          </p>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-success">
                            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            Compra Verificada ({item.orderCode})
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEvaluatingItem({
                            productId: item.productId,
                            productName: item.productName,
                          });
                          setRevError(null);
                        }}
                        className="shrink-0 rounded-full bg-plum px-4 py-2 text-xs font-bold text-pearl hover:bg-ink cursor-pointer"
                      >
                        Avaliar
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {evaluatingItem && (
                <form
                  onSubmit={handleSubmitVerifiedReview}
                  className="lumina-card-lg p-6 space-y-4 border-rose-gold/35"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-2xl font-semibold text-ink">
                      Avaliar: {evaluatingItem.productName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEvaluatingItem(null)}
                      className="text-xs font-bold text-ink-soft hover:text-ink cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRating(s)}
                        className="p-1 cursor-pointer"
                        aria-label={`${s} estrelas`}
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
                  <input
                    type="text"
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    placeholder="Título (opcional)"
                    className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Conte sua experiência com este produto..."
                    className="w-full rounded-2xl bg-blush-50 px-4 py-3 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                  />
                  {revError && (
                    <p className="text-xs font-bold text-danger">{revError}</p>
                  )}
                  <button
                    type="submit"
                    className="inline-flex h-11 items-center justify-center rounded-full bg-plum px-7 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
                  >
                    Enviar com Compra Verificada
                  </button>
                </form>
              )}
            </section>

            {/* Avaliações enviadas */}
            <section className="space-y-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                Suas avaliações enviadas
              </h2>
              {customerReviews.length === 0 ? (
                <div className="lumina-card p-6 text-sm text-ink-soft">
                  Você ainda não enviou nenhuma avaliação.{' '}
                  <Link
                    href="/feedbacks"
                    className="font-bold text-rose-500 hover:underline"
                  >
                    Deixar um depoimento geral
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {customerReviews.map((rev) => {
                    const prod = rev.productId
                      ? products.find((p) => p.id === rev.productId)
                      : null;
                    return (
                      <article key={rev.id} className="lumina-card p-5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star
                                key={idx}
                                className={cn(
                                  'h-4 w-4',
                                  idx < rev.rating
                                    ? 'fill-gold-light text-rose-gold'
                                    : 'text-blush-300'
                                )}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            {rev.isVerifiedPurchase && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-0.5 text-[10px] font-bold text-success">
                                <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                                Compra Verificada
                              </span>
                            )}
                            <span
                              className={cn(
                                'rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                                rev.status === 'aprovada'
                                  ? 'bg-success/12 text-success'
                                  : rev.status === 'recusada'
                                    ? 'bg-danger/10 text-danger'
                                    : 'bg-warning/12 text-warning'
                              )}
                            >
                              {rev.status === 'aprovada'
                                ? 'Publicada'
                                : rev.status === 'recusada'
                                  ? 'Recusada'
                                  : 'Pendente'}
                            </span>
                          </div>
                        </div>
                        {prod && (
                          <p className="text-xs font-bold text-rose-500">
                            {prod.name}
                          </p>
                        )}
                        {rev.title && (
                          <h3 className="text-sm font-bold text-ink">{rev.title}</h3>
                        )}
                        <p className="text-sm text-ink-soft">{rev.comment}</p>
                        {rev.storeReply && (
                          <div className="rounded-xl bg-blush-50 px-3 py-2 text-xs text-ink">
                            <strong className="text-rose-gold">Resposta da loja:</strong>{' '}
                            {rev.storeReply}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Aba Meus Dados */}
        {tab === 'dados' && (
          <div className="max-w-2xl space-y-6">
            <div className="lumina-card-lg p-6 sm:p-8 space-y-6">
              <h2 className="font-serif text-3xl font-semibold text-ink">
                Meus Dados
              </h2>
              <form onSubmit={handleSaveData} className="space-y-4">
                <div>
                  <label
                    htmlFor="account-name"
                    className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
                  >
                    Nome completo
                  </label>
                  <input
                    id="account-name"
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="h-12 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft">
                    WhatsApp verificado
                  </label>
                  <input
                    type="text"
                    disabled
                    value={customerSession.whatsapp}
                    className="h-12 w-full rounded-full bg-blush-100/70 px-4 text-sm font-semibold text-ink-soft lumina-border-rose-soft cursor-not-allowed"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs sm:text-sm text-ink-soft cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customerSession.marketingOptIn}
                    onChange={(e) =>
                      updateCustomerSession({ marketingOptIn: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 accent-plum shrink-0"
                  />
                  <span>
                    Desejo receber novidades e promoções ocasionais no meu WhatsApp
                    (Clube LUMINÁ).
                  </span>
                </label>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="submit"
                    className="inline-flex h-11 items-center justify-center rounded-full bg-plum px-7 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
                  >
                    Salvar alterações
                  </button>
                  <button
                    type="button"
                    onClick={handleExportMyData}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-blush-100 px-5 text-xs font-bold text-ink hover:bg-blush-200 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Baixar meus dados (.json)
                  </button>
                  <button
                    type="button"
                    onClick={logoutCustomer}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-rose-gold/30 px-6 text-xs font-bold text-ink-soft hover:bg-blush-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sair
                  </button>
                </div>
              </form>
            </div>

            {/* Seção LGPD — Privacidade e Exclusão de Conta */}
            <section className="lumina-card border-danger/25 p-6 sm:p-8 space-y-4">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-ink">
                    Privacidade e Exclusão de Conta (LGPD)
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-ink-soft">
                    Você tem controle total sobre seus dados pessoais. Ao
                    excluir sua conta:
                  </p>
                </div>
              </div>

              <ul className="list-disc pl-5 text-xs sm:text-sm text-ink-soft space-y-1.5">
                <li>
                  Apagamos imediatamente sua conta, nome, WhatsApp, favoritos e
                  endereços salvos;
                </li>
                <li>
                  Pedidos antigos são <strong>anonimizados</strong> (nome
                  substituído por <em>&ldquo;Conta excluída (LGPD)&rdquo;</em>,
                  sem telefone nem endereço) apenas para manter a integridade
                  financeira da loja;
                </li>
                <li>
                  Avaliações enviadas perdem vínculo com seu nome e ficam como{' '}
                  <em>&ldquo;Cliente LUMINÁ&rdquo;</em>.
                </li>
              </ul>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirmText('');
                    setDeleteError(null);
                    setDeleteModalOpen(true);
                  }}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-danger px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:opacity-90 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Excluir minha conta agora
                </button>
                <Link
                  href="/privacidade"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-rose-gold/30 bg-pearl px-5 text-xs font-bold text-ink hover:bg-blush-50"
                >
                  Solicitar exclusão / falar sobre meus dados
                </Link>
              </div>
            </section>
          </div>
        )}

        {/* Modal de confirmação de exclusão LGPD */}
        {deleteModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-plum/45 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar exclusão de conta"
          >
            <div className="lumina-card-lg w-full max-w-md p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-2xl font-semibold text-ink">
                  Confirmar exclusão
                </h3>
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  aria-label="Fechar modal"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-blush-50 text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs sm:text-sm leading-relaxed text-ink-soft">
                Esta ação é irreversível. Para confirmar a exclusão imediata dos
                seus dados pessoais e anonimização de pedidos antigos, digite{' '}
                <strong className="text-danger">EXCLUIR</strong> abaixo:
              </p>

              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Digite EXCLUIR"
                className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm font-bold tracking-wider text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
              />

              {deleteError && (
                <p className="text-xs font-bold text-danger">{deleteError}</p>
              )}

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  className="h-11 flex-1 rounded-full border border-rose-gold/30 text-xs font-bold text-ink-soft hover:bg-blush-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={handleConfirmDeleteAccount}
                  className="h-11 flex-1 rounded-full bg-danger px-4 text-xs font-extrabold uppercase tracking-wider text-pearl hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {deletingAccount ? 'Excluindo...' : 'Confirmar exclusão'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
