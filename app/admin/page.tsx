'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CircleDollarSign,
  MessageSquareHeart,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import {
  cn,
  formatBRL,
  formatDateBR,
  ORDER_STATUS_META,
} from '@/lib/format';

export default function AdminDashboardPage() {
  const { hydrated, products, orders, reviews } = useLuminaStore();

  const stats = useMemo(() => {
    const pendingOrders = orders.filter(
      (o) => o.status === 'novo' || o.status === 'aguardando_contato'
    );
    const nonCanceledTotal = orders
      .filter((o) => o.status !== 'cancelado')
      .reduce((sum, o) => sum + o.estimatedTotal, 0);
    const lowStockProducts = products.filter(
      (p) => p.isActive && p.stock <= p.lowStockThreshold
    );
    const outOfStockCount = lowStockProducts.filter((p) => p.stock === 0).length;
    const pendingReviews = reviews.filter((r) => r.status === 'pendente');

    return {
      pendingOrdersCount: pendingOrders.length,
      nonCanceledTotal,
      lowStockProducts,
      outOfStockCount,
      pendingReviewsCount: pendingReviews.length,
    };
  }, [products, orders, reviews]);

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl py-10 text-sm text-ink-soft">
        Carregando painel...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Cabeçalho + atalhos rápidos */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Visão geral em tempo real
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Painel da <em className="italic font-medium">LUMINÁ</em>
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Todas as alterações feitas aqui refletem instantaneamente na vitrine.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/produtos?novo=1"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-plum px-4 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Novo Produto
          </Link>
          <Link
            href="/admin/pedidos?status=pendentes"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-pearl px-4 text-xs font-bold text-ink lumina-border-rose hover:bg-blush-100"
          >
            Ver Pedidos Pendentes
          </Link>
          <Link
            href="/admin/avaliacoes"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-pearl px-4 text-xs font-bold text-ink lumina-border-rose hover:bg-blush-100"
          >
            Moderar Avaliações
          </Link>
        </div>
      </div>

      {/* 4 KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/pedidos?status=pendentes"
          className="lumina-card group p-5 transition-all hover:-translate-y-0.5 hover:border-rose-gold/40"
        >
          <div className="flex items-center justify-between text-rose-500">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em]">
              Novos / Aguardando contato
            </span>
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-plum">
            {stats.pendingOrdersCount}
          </p>
          <p className="mt-1 text-xs font-medium text-ink-soft group-hover:text-rose-500">
            {stats.pendingOrdersCount === 1
              ? '1 pedido aguardando atendimento'
              : `${stats.pendingOrdersCount} pedidos aguardando atendimento`}
          </p>
        </Link>

        <div className="lumina-card p-5">
          <div className="flex items-center justify-between text-success">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em]">
              Valor estimado dos pedidos
            </span>
            <CircleDollarSign className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-plum">
            {formatBRL(stats.nonCanceledTotal)}
          </p>
          <p className="mt-1 text-xs font-medium text-ink-soft">
            {orders.filter((o) => o.status !== 'cancelado').length} pedido(s) ativo(s)
          </p>
        </div>

        <Link
          href="/admin/produtos"
          className="lumina-card group p-5 transition-all hover:-translate-y-0.5 hover:border-rose-gold/40"
        >
          <div className="flex items-center justify-between text-warning">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em]">
              Estoque baixo / Esgotado
            </span>
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-plum">
            {stats.lowStockProducts.length}
          </p>
          <p className="mt-1 text-xs font-medium text-ink-soft group-hover:text-warning">
            {stats.outOfStockCount > 0
              ? `${stats.outOfStockCount} esgotado(s) agora`
              : 'Nenhum esgotado no momento'}
          </p>
        </Link>

        <Link
          href="/admin/avaliacoes"
          className="lumina-card group p-5 transition-all hover:-translate-y-0.5 hover:border-rose-gold/40"
        >
          <div className="flex items-center justify-between text-rose-gold">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.12em]">
              Avaliações pendentes
            </span>
            <MessageSquareHeart className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-plum">
            {stats.pendingReviewsCount}
          </p>
          <p className="mt-1 text-xs font-medium text-ink-soft group-hover:text-rose-500">
            Aguardando sua moderação
          </p>
        </Link>
      </div>

      {/* Últimos pedidos + Alertas de estoque */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-8 lumina-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Últimos pedidos
            </h2>
            <Link
              href="/admin/pedidos"
              className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-rose-500 hover:text-plum"
            >
              Ver todos
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="rounded-2xl bg-blush-50 px-5 py-10 text-center text-sm text-ink-soft lumina-border-rose-soft">
              Nenhum pedido recebido ainda. Faça um pedido de teste pela vitrine
              para acompanhá-lo aqui em tempo real.
            </div>
          ) : (
            <div className="divide-y divide-rose-gold/12">
              {recentOrders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status];
                return (
                  <div
                    key={order.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-plum">
                          {order.code}
                        </span>
                        <span
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider',
                            statusMeta.badgeClass
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-ink truncate">
                        {order.customerName} · {order.customerWhatsapp}
                      </p>
                      <p className="text-[11px] text-ink-soft">
                        {formatDateBR(order.createdAt)} · {order.items.length}{' '}
                        {order.items.length === 1 ? 'item' : 'itens'} ·{' '}
                        <strong className="text-plum">
                          {formatBRL(order.estimatedTotal)}
                        </strong>
                      </p>
                    </div>
                    <Link
                      href={`/admin/pedidos?pedido=${encodeURIComponent(order.code)}`}
                      className="inline-flex h-9 shrink-0 self-start sm:self-auto items-center justify-center rounded-full bg-blush-100 px-4 text-xs font-bold text-ink hover:bg-plum hover:text-pearl transition-colors"
                    >
                      Abrir detalhe
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="min-w-0 lg:col-span-4 lumina-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Alerta de estoque
            </h2>
            <Link
              href="/admin/produtos"
              className="text-xs font-extrabold uppercase tracking-wider text-rose-500 hover:text-plum"
            >
              Gerenciar
            </Link>
          </div>

          {stats.lowStockProducts.length === 0 ? (
            <div className="rounded-2xl bg-success/8 px-4 py-6 text-center text-xs font-semibold text-success">
              Tudo certo! Todos os produtos ativos estão acima do estoque mínimo.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {stats.lowStockProducts.slice(0, 6).map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-blush-50 p-3 lumina-border-rose-soft"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={product.imageOriginal || product.imageCutout}
                      alt={product.name}
                      className="h-10 w-10 rounded-xl object-cover bg-blush-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-ink-soft">
                        Mín.: {product.lowStockThreshold} un.
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase',
                      product.stock === 0
                        ? 'bg-danger/12 text-danger'
                        : 'bg-warning/15 text-warning'
                    )}
                  >
                    {product.stock === 0 ? 'Esgotado' : `${product.stock} un.`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
