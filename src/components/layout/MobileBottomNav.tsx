'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Grid2X2, Home, Search, ShoppingBag, User } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn } from '@/lib/format';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cartCount, cartDrawerOpen, customerSession, setCartDrawerOpen, hydrated } =
    useLuminaStore();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onSearchState = (e: Event) => {
      const customEvent = e as CustomEvent<{ open?: boolean }>;
      setSearchOpen(Boolean(customEvent.detail?.open));
    };
    window.addEventListener('lumina:search-state', onSearchState);
    return () => window.removeEventListener('lumina:search-state', onSearchState);
  }, []);

  const handleOpenSearch = () => {
    if (!searchOpen) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.dispatchEvent(new CustomEvent('lumina:open-search'));
  };

  const isHome = pathname === '/';
  const isCatalog =
    (pathname?.startsWith('/catalogo') || pathname?.startsWith('/categoria')) ?? false;
  const isAccount =
    (pathname?.startsWith('/minha-conta') || pathname === '/entrar') ?? false;

  const activeTabIndex = cartDrawerOpen
    ? 3
    : searchOpen
      ? 2
      : isHome
        ? 0
        : isCatalog
          ? 1
          : isAccount
            ? 4
            : -1;

  const itemClass = (active: boolean) =>
    cn(
      'relative z-10 flex w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-full h-[42px] px-1 text-[10px] leading-none font-bold transition-[color,transform] duration-200 active:scale-90',
      active ? 'text-[#4A1C2B]' : 'text-ink-soft hover:text-ink'
    );

  return (
    <nav
      aria-label="Atalhos inferiores"
      className="fixed left-1/2 -translate-x-1/2 bottom-[calc(10px+env(safe-area-inset-bottom))] w-[calc(100%-24px)] max-w-[380px] z-40 h-[54px] px-2 rounded-full bg-white/85 backdrop-blur-xl border border-white/80 shadow-[0_10px_30px_rgba(74,28,43,0.12)] flex items-center lg:hidden"
    >
      <div className="relative grid w-full grid-cols-5 items-center">
        {/* Indicador deslizante acelerado por GPU */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-0 top-0 h-[42px] w-1/5 rounded-full bg-[#FBE4E7] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform',
            activeTabIndex < 0 ? 'opacity-0' : 'opacity-100'
          )}
          style={{
            transform: `translate3d(${Math.max(0, activeTabIndex) * 100}%, 0, 0)`,
          }}
        />

        <Link href="/" className={itemClass(activeTabIndex === 0)}>
          <Home className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="truncate">Início</span>
        </Link>

        <Link href="/catalogo" className={itemClass(activeTabIndex === 1)}>
          <Grid2X2 className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="truncate">Catálogo</span>
        </Link>

        <button
          type="button"
          data-mobile-search-toggle="true"
          onClick={handleOpenSearch}
          className={cn(itemClass(activeTabIndex === 2), 'cursor-pointer')}
        >
          <Search className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="truncate">Busca</span>
        </button>

        <button
          type="button"
          onClick={() => setCartDrawerOpen(true)}
          className={cn(itemClass(activeTabIndex === 3), 'cursor-pointer')}
          aria-label={`Abrir sacola (${hydrated ? cartCount : 0} itens)`}
        >
          <span className="relative inline-flex">
            <ShoppingBag className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {hydrated && cartCount > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-plum px-1 text-[9px] font-extrabold text-pearl ring-1 ring-white/80">
                {cartCount}
              </span>
            )}
          </span>
          <span className="truncate">Sacola</span>
        </button>

        <Link
          href={hydrated && customerSession ? '/minha-conta' : '/entrar'}
          className={itemClass(activeTabIndex === 4)}
        >
          <User className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="truncate">Conta</span>
        </Link>
      </div>
    </nav>
  );
}
