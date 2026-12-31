'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Grid2X2, Home, Search, ShoppingBag, User } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn } from '@/lib/format';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cartCount, customerSession, setCartDrawerOpen, hydrated } = useLuminaStore();

  const handleOpenSearch = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.dispatchEvent(new CustomEvent('lumina:open-search'));
  };

  const itemClass = (active: boolean) =>
    cn(
      'flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold transition-colors min-h-[56px]',
      active ? 'text-rose-500' : 'text-ink-soft hover:text-ink'
    );

  return (
    <nav
      aria-label="Atalhos inferiores"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-rose-gold/15 bg-pearl/95 backdrop-blur-md lumina-shadow md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around px-1">
        <Link href="/" className={itemClass(pathname === '/')}>
          <Home className="h-[19px] w-[19px]" aria-hidden="true" />
          <span className="truncate">Início</span>
        </Link>

        <Link
          href="/catalogo"
          className={itemClass(
            (pathname?.startsWith('/catalogo') || pathname?.startsWith('/categoria')) ?? false
          )}
        >
          <Grid2X2 className="h-[19px] w-[19px]" aria-hidden="true" />
          <span className="truncate">Catálogo</span>
        </Link>

        <button
          type="button"
          onClick={handleOpenSearch}
          className={cn(itemClass(false), 'cursor-pointer')}
        >
          <Search className="h-[19px] w-[19px]" aria-hidden="true" />
          <span className="truncate">Busca</span>
        </button>

        <button
          type="button"
          onClick={() => setCartDrawerOpen(true)}
          className={cn(itemClass(false), 'relative cursor-pointer')}
          aria-label={`Abrir sacola (${hydrated ? cartCount : 0} itens)`}
        >
          <span className="relative inline-flex">
            <ShoppingBag className="h-[19px] w-[19px]" aria-hidden="true" />
            {hydrated && cartCount > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-plum px-1 text-[9px] font-extrabold text-pearl">
                {cartCount}
              </span>
            )}
          </span>
          <span className="truncate">Sacola</span>
        </button>

        <Link
          href={hydrated && customerSession ? '/minha-conta' : '/entrar'}
          className={itemClass(
            (pathname?.startsWith('/minha-conta') || pathname === '/entrar') ?? false
          )}
        >
          <User className="h-[19px] w-[19px]" aria-hidden="true" />
          <span className="truncate">Conta</span>
        </Link>
      </div>
    </nav>
  );
}
