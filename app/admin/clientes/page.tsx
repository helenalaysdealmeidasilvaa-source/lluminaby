'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  MessageCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import {
  generateRandomPin,
  isValidPin,
  normalizeLocalWhatsapp,
} from '@/lib/customerAuth';
import {
  cn,
  digitsOnly,
  formatBRL,
  formatDateBR,
  formatWhatsAppBR,
  normalizeText,
  ORDER_STATUS_META,
} from '@/lib/format';
import { Order } from '@/types/lumina';

interface CustomerItem {
  id: string;
  fullName: string;
  whatsapp: string;
  localWhatsapp: string;
  createdAt: string;
  hasAccount: boolean;
  orderCount: number;
  deliveredCount: number;
  inProgressCount: number;
  totalSpent: number;
  averageTicket: number;
  lastOrderAt: string | null;
  orders: Order[];
}

interface DemoAccount {
  id: string;
  fullName: string;
  whatsapp: string;
  createdAt: string;
}

function buildMetrics(orders: Order[]) {
  const nonCanceled = orders.filter((o) => o.status !== 'cancelado');
  const totalSpent = Number(
    nonCanceled.reduce((sum, o) => sum + o.estimatedTotal, 0).toFixed(2)
  );
  const deliveredCount = orders.filter((o) => o.status === 'entregue').length;
  const inProgressCount = orders.filter(
    (o) => o.status !== 'entregue' && o.status !== 'cancelado'
  ).length;
  const averageTicket =
    nonCanceled.length > 0
      ? Number((totalSpent / nonCanceled.length).toFixed(2))
      : 0;
  const sorted = [...orders].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  return {
    orderCount: orders.length,
    deliveredCount,
    inProgressCount,
    totalSpent,
    averageTicket,
    lastOrderAt: sorted[0]?.createdAt ?? null,
    orders: sorted,
  };
}

function buildWhatsAppUrl(rawWhatsapp: string, text?: string): string {
  const d = digitsOnly(rawWhatsapp);
  const target = d.startsWith('55') ? d : `55${d}`;
  const base = `https://wa.me/${target}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export default function AdminClientesPage() {
  const { hydrated, orders, showToast, storeSettings } = useLuminaStore();

  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'supabase' | 'demo'>('demo');
  const [remoteCustomers, setRemoteCustomers] = useState<CustomerItem[]>([]);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Estado do reset de PIN
  const [newPinDraft, setNewPinDraft] = useState('');
  const [resettingPin, setResettingPin] = useState(false);
  const [resetResult, setResetResult] = useState<{
    customerId: string;
    pin: string;
    copied: boolean;
  } | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/customers', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        mode?: 'supabase' | 'demo';
        customers?: CustomerItem[];
        demoAccounts?: DemoAccount[];
      };
      if (data.mode === 'supabase' && Array.isArray(data.customers)) {
        setMode('supabase');
        setRemoteCustomers(data.customers);
      } else {
        setMode('demo');
        setDemoAccounts(Array.isArray(data.demoAccounts) ? data.demoAccounts : []);
      }
    } catch {
      // mantém estado atual
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void loadCustomers();
  }, [hydrated, loadCustomers]);

  const customers = useMemo<CustomerItem[]>(() => {
    if (mode === 'supabase') return remoteCustomers;

    const matchedOrderIds = new Set<string>();
    const list: CustomerItem[] = [];

    for (const acc of demoAccounts) {
      const localWa = normalizeLocalWhatsapp(acc.whatsapp);
      const matched = orders.filter((o) => {
        if (o.customerWhatsapp === 'REMOVIDO') return false;
        const ok = normalizeLocalWhatsapp(o.customerWhatsapp) === localWa;
        if (ok) matchedOrderIds.add(o.id);
        return ok;
      });
      list.push({
        id: acc.id,
        fullName: acc.fullName,
        whatsapp: localWa ? formatWhatsAppBR(localWa) : acc.whatsapp,
        localWhatsapp: localWa,
        createdAt: acc.createdAt,
        hasAccount: true,
        ...buildMetrics(matched),
      });
    }

    const guestBuckets = new Map<
      string,
      { fullName: string; whatsapp: string; localWa: string; createdAt: string; orders: Order[] }
    >();
    for (const o of orders) {
      if (matchedOrderIds.has(o.id)) continue;
      if (
        o.customerWhatsapp === 'REMOVIDO' ||
        o.customerName === 'Conta excluída (LGPD)'
      ) {
        continue;
      }
      const localWa = normalizeLocalWhatsapp(o.customerWhatsapp);
      if (!localWa) continue;
      const existing = guestBuckets.get(localWa);
      if (existing) {
        existing.orders.push(o);
        if (o.createdAt < existing.createdAt) existing.createdAt = o.createdAt;
      } else {
        guestBuckets.set(localWa, {
          fullName: o.customerName,
          whatsapp: formatWhatsAppBR(localWa),
          localWa,
          createdAt: o.createdAt,
          orders: [o],
        });
      }
    }

    for (const b of guestBuckets.values()) {
      list.push({
        id: `guest-${b.localWa}`,
        fullName: b.fullName,
        whatsapp: b.whatsapp,
        localWhatsapp: b.localWa,
        createdAt: b.createdAt,
        hasAccount: false,
        ...buildMetrics(b.orders),
      });
    }

    return list.sort((a, b) => {
      const aRef = a.lastOrderAt ?? a.createdAt;
      const bRef = b.lastOrderAt ?? b.createdAt;
      return bRef.localeCompare(aRef);
    });
  }, [mode, remoteCustomers, demoAccounts, orders]);

  const filteredCustomers = useMemo(() => {
    const q = normalizeText(query);
    const qDigits = digitsOnly(query);
    if (!q && !qDigits) return customers;
    return customers.filter((c) => {
      if (q && normalizeText(c.fullName).includes(q)) return true;
      if (qDigits && c.localWhatsapp.includes(qDigits)) return true;
      return false;
    });
  }, [customers, query]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedId) ?? null,
    [customers, selectedId]
  );

  const summary = useMemo(() => {
    const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    const registeredCount = customers.filter((c) => c.hasAccount).length;
    return {
      totalCustomers: customers.length,
      registeredCount,
      totalRevenue,
    };
  }, [customers]);

  const handleOpenCustomer = (customer: CustomerItem) => {
    setSelectedId(customer.id);
    setNewPinDraft('');
    setResetResult(null);
  };

  const handleResetPin = async () => {
    if (!selectedCustomer || !selectedCustomer.hasAccount) return;
    if (!isValidPin(newPinDraft)) {
      showToast('Digite exatamente 6 números para o novo PIN.', 'warning');
      return;
    }

    setResettingPin(true);
    try {
      const res = await fetch(
        `/api/admin/customers/${encodeURIComponent(selectedCustomer.id)}/reset-pin`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newPin: newPinDraft }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Erro ao redefinir o PIN.', 'error');
        return;
      }
      setResetResult({
        customerId: selectedCustomer.id,
        pin: newPinDraft,
        copied: false,
      });
      setNewPinDraft('');
      showToast('PIN da cliente redefinido com sucesso!', 'success');
    } catch {
      showToast('Falha de conexão ao redefinir PIN.', 'error');
    } finally {
      setResettingPin(false);
    }
  };

  const buildPinNoticeMessage = (customer: CustomerItem, pin: string) =>
    `Olá, ${customer.fullName.split(' ')[0]}! Redefinimos seu PIN de acesso na ${storeSettings.name || 'LUMINÁ'}. Seu novo PIN de 6 dígitos é: ${pin}`;

  const handleCopyPinNotice = async (customer: CustomerItem, pin: string) => {
    try {
      await navigator.clipboard.writeText(buildPinNoticeMessage(customer, pin));
      setResetResult({ customerId: customer.id, pin, copied: true });
      showToast('Aviso copiado para a área de transferência!', 'success');
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'warning');
    }
  };

  if (!hydrated || loading) {
    return (
      <div className="mx-auto max-w-6xl py-10 text-sm text-ink-soft">
        Carregando clientes...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Relacionamento e histórico
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Clientes
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Consulte histórico de compras, valor total gasto e redefina o PIN de
            acesso quando necessário.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadCustomers()}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-rose-gold/25 bg-pearl px-4 text-xs font-bold text-ink hover:bg-blush-100 cursor-pointer shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Atualizar
        </button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="lumina-card p-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-rose-gold">
            Total de clientes
          </p>
          <p className="mt-2 text-3xl font-extrabold text-plum">
            {summary.totalCustomers}
          </p>
          <p className="mt-1 text-xs text-ink-soft">
            {summary.registeredCount} com conta e PIN cadastrado
          </p>
        </div>
        <div className="lumina-card p-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-success">
            Total gasto (não cancelados)
          </p>
          <p className="mt-2 text-3xl font-extrabold text-plum">
            {formatBRL(summary.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-ink-soft">
            Soma de compras vinculadas e por WhatsApp
          </p>
        </div>
        <div className="lumina-card p-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-rose-500">
            Pedidos no sistema
          </p>
          <p className="mt-2 text-3xl font-extrabold text-plum">
            {customers.reduce((sum, c) => sum + c.orderCount, 0)}
          </p>
          <p className="mt-1 text-xs text-ink-soft">
            Exclui clientes anonimizados (LGPD)
          </p>
        </div>
      </div>

      {/* Busca */}
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-gold"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome ou WhatsApp..."
          aria-label="Buscar cliente por nome ou WhatsApp"
          className="h-11 w-full rounded-full bg-pearl pl-11 pr-4 text-sm text-ink lumina-border-rose focus:outline-none focus:ring-2 focus:ring-rose-500/25"
        />
      </div>

      {/* Lista */}
      {filteredCustomers.length === 0 ? (
        <div className="lumina-card p-10 text-center space-y-2">
          <Users
            className="mx-auto h-10 w-10 text-rose-gold/70"
            aria-hidden="true"
          />
          <p className="text-sm font-bold text-ink">
            Nenhuma cliente encontrada
          </p>
          <p className="text-xs text-ink-soft">
            {query
              ? 'Tente buscar por outro nome ou número de WhatsApp.'
              : 'Quando clientes criarem conta ou enviarem pedidos, aparecerão aqui.'}
          </p>
        </div>
      ) : (
        <div className="lumina-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-rose-gold/12 bg-blush-50/70 text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink-soft">
                <tr>
                  <th className="px-5 py-3.5">Cliente</th>
                  <th className="px-4 py-3.5">WhatsApp</th>
                  <th className="px-4 py-3.5">Cadastro</th>
                  <th className="px-4 py-3.5 text-center">Pedidos</th>
                  <th className="px-4 py-3.5 text-right">Total gasto</th>
                  <th className="px-4 py-3.5 text-right">Ticket médio</th>
                  <th className="px-4 py-3.5">Último pedido</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-gold/10">
                {filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="transition-colors hover:bg-blush-50/60"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-ink">{customer.fullName}</p>
                      <span
                        className={cn(
                          'mt-0.5 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold',
                          customer.hasAccount
                            ? 'bg-success/10 text-success'
                            : 'bg-blush-100 text-ink-soft'
                        )}
                      >
                        {customer.hasAccount ? 'Conta ativa (PIN)' : 'Sem conta'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-ink-soft">
                      {customer.whatsapp}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-soft">
                      {formatDateBR(customer.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-center font-extrabold text-plum">
                      {customer.orderCount}
                    </td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-plum">
                      {formatBRL(customer.totalSpent)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-bold text-ink-soft">
                      {customer.averageTicket > 0
                        ? formatBRL(customer.averageTicket)
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-soft">
                      {customer.lastOrderAt
                        ? formatDateBR(customer.lastOrderAt)
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenCustomer(customer)}
                        className="inline-flex h-9 items-center justify-center rounded-full bg-blush-100 px-4 text-xs font-bold text-ink hover:bg-plum hover:text-pearl transition-colors cursor-pointer"
                      >
                        Ver detalhes
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Drawer de Detalhe da Cliente */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes de ${selectedCustomer.fullName}`}
        >
          <div
            className="animate-overlay-in absolute inset-0 bg-plum/35 backdrop-blur-[2px]"
            onClick={() => setSelectedId(null)}
          />
          <aside className="animate-drawer-in relative flex h-full w-full max-w-lg flex-col bg-pearl lumina-shadow-lg">
            <div className="flex items-start justify-between gap-3 border-b border-rose-gold/12 p-5 sm:p-6">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-rose-gold">
                  {selectedCustomer.hasAccount
                    ? 'Cliente com conta ativa'
                    : 'Compra sem login'}
                </p>
                <h2 className="mt-0.5 truncate font-serif text-3xl font-semibold text-ink">
                  {selectedCustomer.fullName}
                </h2>
                <p className="text-xs font-semibold text-ink-soft">
                  {selectedCustomer.whatsapp} · Cadastro em{' '}
                  {formatDateBR(selectedCustomer.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Fechar detalhes da cliente"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush-100 text-ink hover:bg-blush-200 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto lumina-scroll p-5 sm:p-6 space-y-6">
              {/* Resumo financeiro */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-blush-50 p-4 lumina-border-rose-soft">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-gold">
                    Total já gasto
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-plum">
                    {formatBRL(selectedCustomer.totalSpent)}
                  </p>
                </div>
                <div className="rounded-2xl bg-blush-50 p-4 lumina-border-rose-soft">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-gold">
                    Ticket médio
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-plum">
                    {selectedCustomer.averageTicket > 0
                      ? formatBRL(selectedCustomer.averageTicket)
                      : '—'}
                  </p>
                </div>
                <div className="rounded-2xl bg-blush-50 p-4 lumina-border-rose-soft">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-success">
                    Pedidos entregues
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-plum">
                    {selectedCustomer.deliveredCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-blush-50 p-4 lumina-border-rose-soft">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-warning">
                    Em andamento
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-plum">
                    {selectedCustomer.inProgressCount}
                  </p>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(selectedCustomer.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-success/12 text-xs font-extrabold uppercase tracking-wider text-success hover:bg-success hover:text-pearl transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Chamar no WhatsApp
              </a>

              {/* Redefinir PIN */}
              {selectedCustomer.hasAccount && (
                <section className="rounded-2xl border border-rose-gold/20 bg-blush-50/70 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-rose-gold" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-ink">
                      Redefinir PIN da cliente
                    </h3>
                  </div>
                  <p className="text-xs text-ink-soft">
                    Defina um novo PIN de 6 dígitos (manual ou gerado). O contador
                    de tentativas bloqueadas desse WhatsApp será liberado na hora.
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={newPinDraft}
                      onChange={(e) =>
                        setNewPinDraft(digitsOnly(e.target.value).slice(0, 6))
                      }
                      placeholder="6 dígitos"
                      aria-label="Novo PIN de 6 dígitos"
                      className={cn(
                        'h-10 w-40 rounded-full bg-pearl px-3.5 text-center font-mono text-sm font-extrabold text-plum lumina-border-rose focus:outline-none',
                        newPinDraft ? 'tracking-[0.24em]' : 'tracking-normal'
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setNewPinDraft(generateRandomPin())}
                      className="inline-flex h-10 items-center rounded-full border border-rose-gold/30 bg-pearl px-3.5 text-xs font-bold text-ink hover:bg-blush-100 cursor-pointer"
                    >
                      Gerar PIN
                    </button>
                    <button
                      type="button"
                      disabled={resettingPin || !isValidPin(newPinDraft)}
                      onClick={() => void handleResetPin()}
                      className="inline-flex h-10 items-center rounded-full bg-plum px-4 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink disabled:opacity-50 cursor-pointer"
                    >
                      {resettingPin ? 'Salvando...' : 'Redefinir PIN'}
                    </button>
                  </div>

                  {resetResult && resetResult.customerId === selectedCustomer.id && (
                    <div className="rounded-2xl bg-success/10 p-3.5 space-y-2.5 text-xs text-success">
                      <p className="font-bold">
                        PIN atualizado para{' '}
                        <span className="font-mono text-sm tracking-widest">
                          {resetResult.pin}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyPinNotice(
                              selectedCustomer,
                              resetResult.pin
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-pearl px-3 text-[11px] font-bold text-ink lumina-border-rose-soft hover:bg-blush-100 cursor-pointer"
                        >
                          {resetResult.copied ? (
                            <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {resetResult.copied ? 'Aviso copiado!' : 'Copiar aviso'}
                        </button>
                        <a
                          href={buildWhatsAppUrl(
                            selectedCustomer.whatsapp,
                            buildPinNoticeMessage(selectedCustomer, resetResult.pin)
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-success px-3 text-[11px] font-bold text-pearl hover:opacity-90"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Enviar no WhatsApp
                        </a>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Histórico completo de compras */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-2xl font-semibold text-ink">
                    Histórico de compras ({selectedCustomer.orders.length})
                  </h3>
                  <Link
                    href="/admin/pedidos"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:underline"
                  >
                    Ver todos
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>

                {selectedCustomer.orders.length === 0 ? (
                  <div className="rounded-2xl bg-blush-50 p-6 text-center text-xs text-ink-soft">
                    <ShoppingBag
                      className="mx-auto mb-2 h-7 w-7 text-rose-gold/60"
                      aria-hidden="true"
                    />
                    Esta cliente ainda não possui pedidos registrados.
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {selectedCustomer.orders.map((order) => {
                      const statusMeta = ORDER_STATUS_META[order.status];
                      const itemsSummary = order.items
                        .map((i) => `${i.quantity}x ${i.productName}`)
                        .join(', ');
                      return (
                        <li
                          key={order.id}
                          className="rounded-2xl bg-blush-50/70 p-4 lumina-border-rose-soft space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-sm font-extrabold text-plum">
                              {order.code}
                            </span>
                            <span
                              className={cn(
                                'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider',
                                statusMeta.badgeClass
                              )}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                          <p className="text-xs text-ink-soft">
                            {formatDateBR(order.createdAt)} ·{' '}
                            {itemsSummary || 'Sem itens'}
                          </p>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-sm font-extrabold text-plum">
                              {formatBRL(order.estimatedTotal)}
                            </span>
                            <Link
                              href="/admin/pedidos"
                              className="text-[11px] font-bold text-rose-500 hover:underline"
                            >
                              Abrir em Pedidos
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
