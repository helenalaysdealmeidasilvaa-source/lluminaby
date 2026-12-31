'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Package,
  Percent,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn } from '@/lib/format';

const ADMIN_NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/pedidos', label: 'Pedidos', icon: ShoppingBag },
  { href: '/admin/clientes', label: 'Clientes', icon: Users },
  { href: '/admin/produtos', label: 'Produtos', icon: Package },
  { href: '/admin/promocoes', label: 'Promoções', icon: Percent },
  { href: '/admin/avaliacoes', label: 'Avaliações', icon: MessageSquareHeart },
  { href: '/admin/cupons', label: 'Cupons', icon: Tag },
  { href: '/admin/configuracoes', label: 'Configurações', icon: Settings },
] as const;

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const isDev = process.env.NODE_ENV === 'development';
  const {
    resetDemoData,
    refreshAdminData,
    orders,
    reviews,
    storeSettings,
    hydrated,
    supabaseEnabled,
  } = useLuminaStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (pathname === '/admin/login' || !hydrated || !supabaseEnabled) return;
    void refreshAdminData();
  }, [pathname, hydrated, supabaseEnabled, refreshAdminData]);

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } finally {
      router.replace('/admin/login');
      router.refresh();
    }
  };

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  const pendingOrdersCount = hydrated
    ? orders.filter(
        (o) => o.status === 'novo' || o.status === 'aguardando_contato'
      ).length
    : 0;
  const pendingReviewsCount = hydrated
    ? reviews.filter((r) => r.status === 'pendente').length
    : 0;

  const handleReset = () => {
    if (
      window.confirm(
        'Restaurar todos os dados demonstrativos (produtos, pedidos, avaliações, cupons e configurações)?'
      )
    ) {
      resetDemoData();
    }
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Menu do painel" className="flex flex-col gap-1">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === '/admin'
            ? pathname === '/admin'
            : pathname?.startsWith(item.href) ?? false;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors min-h-[44px]',
              active
                ? 'bg-blush-100 text-plum lumina-border-rose-soft'
                : 'text-ink-soft hover:bg-blush-50 hover:text-ink'
            )}
          >
            <Icon
              className={cn('h-4 w-4 shrink-0', active ? 'text-rose-500' : 'text-rose-gold')}
              aria-hidden="true"
            />
            <span className="flex-1 truncate">{item.label}</span>
            {item.href === '/admin/pedidos' && pendingOrdersCount > 0 && (
              <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-pearl">
                {pendingOrdersCount}
              </span>
            )}
            {item.href === '/admin/avaliacoes' && pendingReviewsCount > 0 && (
              <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-extrabold text-warning">
                {pendingReviewsCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-blush-50 text-ink lg:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-rose-gold/15 bg-pearl">
        <div className="flex h-[72px] items-center justify-between border-b border-rose-gold/12 px-5">
          <Link href="/admin" className="flex flex-col leading-none">
            <span className="font-serif text-2xl font-semibold tracking-[0.14em] text-ink">
              LUMINÁ
            </span>
            <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-[0.22em] text-rose-gold">
              Painel da Lojista
            </span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto lumina-scroll p-4">
          {renderNavLinks()}
        </div>

        <div className="border-t border-rose-gold/12 p-4 space-y-2">
          <Link
            href="/"
            className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-plum text-xs font-bold text-pearl transition-colors hover:bg-ink"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Ver Vitrine
          </Link>
          {isDev && storeSettings.demoMode && (
            <button
              type="button"
              onClick={handleReset}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-blush-100 text-xs font-bold text-ink-soft transition-colors hover:bg-blush-200 hover:text-ink cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Resetar demo
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-danger/25 text-xs font-bold text-danger transition-colors hover:bg-danger/10 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sair
          </button>
        </div>
      </aside>

      {/* Drawer Mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu do painel"
        >
          <div
            className="animate-overlay-in absolute inset-0 bg-plum/35 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="animate-drawer-left-in relative flex h-full w-[82%] max-w-[290px] flex-col bg-pearl lumina-shadow-lg">
            <div className="flex h-[68px] items-center justify-between border-b border-rose-gold/12 px-5">
              <div className="flex flex-col leading-none">
                <span className="font-serif text-2xl font-semibold tracking-[0.14em] text-ink">
                  LUMINÁ
                </span>
                <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-[0.22em] text-rose-gold">
                  Painel da Lojista
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Fechar menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush-100 text-ink cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {renderNavLinks(() => setSidebarOpen(false))}
            </div>
            <div className="border-t border-rose-gold/12 p-4 space-y-2">
              <Link
                href="/"
                onClick={() => setSidebarOpen(false)}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-plum text-xs font-bold text-pearl"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Ver Vitrine
              </Link>
              {isDev && storeSettings.demoMode && (
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    handleReset();
                  }}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-blush-100 text-xs font-bold text-ink-soft cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Resetar demo
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  handleLogout();
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-danger/25 text-xs font-bold text-danger cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sair
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Conteúdo Principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[68px] flex-wrap items-center justify-between gap-3 border-b border-rose-gold/15 bg-pearl/90 px-4 py-2.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu do painel"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush-100 text-ink lg:hidden cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            {isDev && storeSettings.demoMode && (
              <div className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-blush-100 px-3 py-1.5 text-[11px] font-semibold text-ink-soft lumina-border-rose-soft">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
                <span className="sm:hidden truncate">Modo Demo</span>
                <span className="hidden sm:inline truncate">
                  Modo Demo — na versão final protegido por login da lojista
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isDev && storeSettings.demoMode && (
              <button
                type="button"
                onClick={handleReset}
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full border border-rose-gold/25 px-3.5 text-xs font-bold text-ink-soft transition-colors hover:bg-blush-100 hover:text-ink cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Resetar
              </button>
            )}
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-plum px-3.5 text-xs font-bold text-pearl transition-colors hover:bg-ink"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Ver Vitrine</span>
              <span className="sm:hidden">Vitrine</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sair do painel"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-danger/25 px-3 text-xs font-bold text-danger transition-colors hover:bg-danger/10 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
