'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { DEMO_CATEGORIES } from '@/data/demo-data';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn, formatBRL, normalizeText } from '@/lib/format';

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    products,
    cartCount,
    favorites,
    customerSession,
    bagPulseKey,
    setCartDrawerOpen,
    hydrated,
  } = useLuminaStore();

  const [scrolled, setScrolled] = useState(false);
  const [logoSrc, setLogoSrc] = useState<'/logo-lumina.png' | null>(
    '/logo-lumina.png'
  );
  const [mobileLogoOk, setMobileLogoOk] = useState(true);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [pulseActive, setPulseActive] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const savedScrollYRef = useRef(0);

  // Detecta rolagem para aplicar fundo pérola translúcido
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Dispara pulso no ícone da sacola quando um item é adicionado
  useEffect(() => {
    if (bagPulseKey === 0) return;
    setPulseActive(true);
    const t = setTimeout(() => setPulseActive(false), 480);
    return () => clearTimeout(t);
  }, [bagPulseKey]);

  // Sincroniza estado da busca com MobileBottomNav e anima entrada/saída suave
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('lumina:search-state', { detail: { open: searchOpen } })
    );
    if (searchOpen) {
      setSearchMounted(true);
      const raf = requestAnimationFrame(() => {
        setSearchVisible(true);
      });
      return () => cancelAnimationFrame(raf);
    }
    setSearchVisible(false);
    const timer = window.setTimeout(() => {
      setSearchMounted(false);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchOpen]);

  // Ouve evento global da MobileBottomNav para abrir/fechar busca
  useEffect(() => {
    const handleOpenSearch = () => {
      setSearchOpen((prev) => {
        const next = !prev;
        if (next) {
          setTimeout(() => searchInputRef.current?.focus(), 60);
        }
        return next;
      });
      setCategoriesOpen(false);
      setMobileMenuOpen(false);
    };
    window.addEventListener('lumina:open-search', handleOpenSearch);
    return () => window.removeEventListener('lumina:open-search', handleOpenSearch);
  }, []);

  // Fecha dropdowns/busca ao clicar fora ou pressionar Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCategoriesOpen(false);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setCategoriesOpen(false);
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        // Não fecha se clicou no botão de busca que controla o estado
        const btn = document.getElementById('header-search-toggle');
        const mobileBtn = (target as Element | null)?.closest?.('[data-mobile-search-toggle]');
        if (!btn?.contains(target) && !mobileBtn) {
          setSearchOpen(false);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  // Fecha menus ao trocar de rota
  useEffect(() => {
    setCategoriesOpen(false);
    setSearchOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  // Controle de entrada/saída suave do drawer mobile (portal)
  useEffect(() => {
    if (mobileMenuOpen) {
      setDrawerMounted(true);
      const raf = requestAnimationFrame(() => {
        setDrawerVisible(true);
      });
      return () => cancelAnimationFrame(raf);
    }
    setDrawerVisible(false);
    const timer = window.setTimeout(() => {
      setDrawerMounted(false);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [mobileMenuOpen]);

  // Scroll lock real (Android Chrome + iOS Safari) enquanto o menu mobile estiver aberto
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const scrollY = window.scrollY;
    savedScrollYRef.current = scrollY;

    const html = document.documentElement;
    const body = document.body;

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'contain';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overscrollBehavior = 'contain';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      body.style.overscrollBehavior = prevBodyOverscroll;
      window.scrollTo({
        top: savedScrollYRef.current,
        behavior: 'instant' as ScrollBehavior,
      });
    };
  }, [mobileMenuOpen]);

  // Contagem real de produtos ativos por categoria
  const categoriesWithCount = useMemo(() => {
    const activeProducts = products.filter((p) => p.isActive);
    return DEMO_CATEGORIES.map((cat) => ({
      ...cat,
      count: activeProducts.filter((p) => p.categorySlug === cat.slug).length,
    }));
  }, [products]);

  const activeProductsCount = useMemo(
    () => products.filter((p) => p.isActive).length,
    [products]
  );

  // Autocomplete em tempo real nos produtos
  const searchResults = useMemo(() => {
    const term = normalizeText(searchQuery);
    const active = products.filter((p) => p.isActive);
    if (!term) return active.slice(0, 5);
    return active
      .filter((p) => {
        const haystack = normalizeText(
          `${p.name} ${p.brand} ${p.category} ${p.shortDescription}`
        );
        return haystack.includes(term);
      })
      .slice(0, 6);
  }, [products, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    if (trimmed) {
      router.push(`/catalogo?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/catalogo');
    }
  };

  const handleLogoError = () => {
    setLogoSrc(null);
  };

  const navLinkClass = (active: boolean) =>
    cn(
      'relative text-[13px] font-semibold tracking-wide transition-colors py-2',
      active ? 'text-rose-500' : 'text-ink hover:text-rose-500'
    );

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 w-full transition-all duration-300',
          scrolled
            ? 'bg-[#fff8f6]/75 backdrop-blur-md border-b border-rose-gold/10 lg:bg-pearl/85 lg:border-rose-gold/15 lg:lumina-shadow'
            : 'bg-transparent border-b border-transparent lg:bg-blush-50/75 lg:backdrop-blur-sm'
        )}
      >
        <div className="mx-auto relative flex h-[62px] lg:h-[72px] max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          {/* Esquerda: Menu Mobile + Logo */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu de navegação"
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/75 text-ink shadow-sm backdrop-blur-sm border border-white/60 transition-colors active:scale-95 hover:bg-white lg:hidden cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link
              href="/"
              className="hidden lg:flex items-center gap-2.5 group shrink-0 min-h-[44px]"
              aria-label="LUMINÁ Beauty & Accessories — Ir para início"
            >
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt="LUMINÁ Beauty & Accessories"
                  onError={handleLogoError}
                  className="h-10 w-10 sm:h-11 sm:w-11 rounded-full object-cover border border-rose-gold/25 bg-blush-200 transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush-200 border border-rose-gold/25 text-rose-gold">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
              <div className="flex flex-col leading-none">
                <span className="font-serif text-[22px] sm:text-[25px] font-semibold tracking-[0.14em] text-ink">
                  LUMINÁ
                </span>
                <span className="hidden sm:block text-[9px] font-bold uppercase tracking-[0.26em] text-rose-gold mt-0.5">
                  Beauty &amp; Accessories
                </span>
              </div>
            </Link>
          </div>

          {/* Centro Mobile: Logo L + LUMINÁ + subtítulo */}
          <Link
            href="/"
            aria-label="LUMINÁ Beauty & Accessories — Ir para início"
            className="lg:hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center leading-none"
          >
            {mobileLogoOk ? (
              <img
                src="/logo-l.png"
                alt="LUMINÁ"
                onError={() => setMobileLogoOk(false)}
                className="h-[22px] w-auto object-contain mb-0.5 mix-blend-multiply"
              />
            ) : (
              <Sparkles className="h-4 w-4 text-rose-gold mb-0.5" aria-hidden="true" />
            )}
            <span className="font-serif text-[20px] font-semibold tracking-[0.18em] text-ink leading-none">
              LUMINÁ
            </span>
            <span className="text-[7.5px] font-bold uppercase tracking-[0.22em] text-rose-gold mt-0.5 whitespace-nowrap">
              BEAUTY &amp; ACCESSORIES
            </span>
          </Link>

          {/* Centro: Navegação Desktop */}
          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-7"
          >
            <Link href="/" className={navLinkClass(pathname === '/')}>
              Início
            </Link>
            <Link
              href="/catalogo"
              className={navLinkClass(pathname?.startsWith('/catalogo') ?? false)}
            >
              Catálogo
            </Link>

            {/* Dropdown real de Categorias */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setCategoriesOpen((prev) => !prev)}
                aria-expanded={categoriesOpen}
                aria-haspopup="menu"
                className={cn(
                  navLinkClass(pathname?.startsWith('/categoria') ?? false),
                  'inline-flex items-center gap-1 cursor-pointer'
                )}
              >
                Categorias
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform duration-200',
                    categoriesOpen && 'rotate-180 text-rose-500'
                  )}
                  aria-hidden="true"
                />
              </button>

              {categoriesOpen && (
                <div
                  role="menu"
                  className="animate-lumina-fade-up absolute left-1/2 top-full mt-3 w-72 -translate-x-1/2 rounded-[22px] bg-pearl p-3 lumina-shadow-lg lumina-border-rose"
                >
                  <div className="mb-2 flex items-center justify-between px-3 pt-1">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-rose-gold">
                      Categorias
                    </span>
                    <span className="text-[11px] font-semibold text-ink-soft">
                      {activeProductsCount} produtos
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {categoriesWithCount.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/categoria/${cat.slug}`}
                        role="menuitem"
                        className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-blush-100 hover:text-rose-500"
                      >
                        <span>{cat.name}</span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[11px] font-bold',
                            cat.count > 0
                              ? 'bg-blush-100 text-rose-gold'
                              : 'bg-blush-50 text-ink-soft/60'
                          )}
                        >
                          {cat.count}
                        </span>
                      </Link>
                    ))}
                  </div>
                  <div className="mt-2 border-t border-rose-gold/12 pt-2">
                    <Link
                      href="/catalogo"
                      className="flex items-center justify-center rounded-full bg-blush-100 px-4 py-2 text-xs font-bold uppercase tracking-wider text-ink transition-colors hover:bg-blush-200"
                    >
                      Ver todos os produtos
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/feedbacks"
              className={navLinkClass(pathname === '/feedbacks')}
            >
              Feedbacks
            </Link>
            <Link href="/sobre" className={navLinkClass(pathname === '/sobre')}>
              Sobre
            </Link>
          </nav>

          {/* Direita: Ações */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              id="header-search-toggle"
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                setCategoriesOpen(false);
                if (!searchOpen) {
                  setTimeout(() => searchInputRef.current?.focus(), 60);
                }
              }}
              aria-label={searchOpen ? 'Fechar busca' : 'Buscar produtos'}
              aria-expanded={searchOpen}
              className={cn(
                'inline-flex h-10 w-10 lg:h-11 lg:w-11 items-center justify-center rounded-2xl lg:rounded-full transition-colors cursor-pointer',
                searchOpen
                  ? 'bg-blush-200 text-ink'
                  : 'text-ink hover:bg-white/60 lg:hover:bg-blush-100 hover:text-rose-500'
              )}
            >
              {searchOpen ? (
                <X className="h-[19px] w-[19px]" aria-hidden="true" />
              ) : (
                <Search className="h-[19px] w-[19px]" aria-hidden="true" />
              )}
            </button>

            <Link
              href="/minha-conta/favoritos"
              aria-label={`Favoritos (${hydrated ? favorites.length : 0})`}
              className="relative hidden lg:inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-blush-100 hover:text-rose-500"
            >
              <Heart className="h-[19px] w-[19px]" aria-hidden="true" />
              {hydrated && favorites.length > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-pearl">
                  {favorites.length}
                </span>
              )}
            </Link>

            <Link
              href={hydrated && customerSession ? '/minha-conta' : '/entrar'}
              aria-label={
                hydrated && customerSession
                  ? `Conta de ${customerSession.fullName}`
                  : 'Entrar na conta'
              }
              className="hidden lg:inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-2.5 text-ink transition-colors hover:bg-blush-100 hover:text-rose-500"
            >
              <User className="h-[19px] w-[19px]" aria-hidden="true" />
              {hydrated && customerSession && (
                <span className="hidden xl:inline text-xs font-bold max-w-[80px] truncate">
                  {customerSession.fullName.split(' ')[0]}
                </span>
              )}
            </Link>

            <button
              id="header-bag-target"
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`Abrir sacola (${hydrated ? cartCount : 0} itens)`}
              className={cn(
                'relative inline-flex h-10 w-10 lg:h-11 lg:w-11 items-center justify-center rounded-2xl lg:rounded-full bg-white/75 lg:bg-blush-100 shadow-sm lg:shadow-none border border-white/60 lg:border-0 backdrop-blur-sm lg:backdrop-blur-none text-ink transition-colors hover:bg-white lg:hover:bg-blush-200 cursor-pointer',
                pulseActive && 'animate-bag-bump'
              )}
            >
              <ShoppingBag className="h-[19px] w-[19px]" aria-hidden="true" />
              {hydrated && cartCount > 0 && (
                <span
                  key={bagPulseKey}
                  className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#4A1C2B] lg:bg-plum px-1 text-[10px] font-extrabold text-pearl ring-2 ring-pearl"
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Barra de busca expansível com autocomplete em tempo real */}
        {searchMounted && (
          <div
            ref={searchWrapRef}
            className={cn(
              'border-t border-rose-gold/12 bg-pearl/95 backdrop-blur-md transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform',
              searchVisible
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 -translate-y-2 pointer-events-none'
            )}
          >
            <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-4 h-4 w-4 text-rose-gold"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por produto, marca ou categoria (ex: LipHoney, Sérum, Vivai)..."
                  className="h-12 w-full rounded-full bg-blush-50 pl-11 pr-28 text-sm text-ink placeholder:text-ink-soft/70 lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 h-9 rounded-full bg-plum px-4 text-xs font-bold text-pearl transition-colors hover:bg-ink cursor-pointer"
                >
                  Buscar
                </button>
              </form>

              {/* Autocomplete */}
              <div className="mt-3">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink-soft">
                    {searchQuery.trim()
                      ? `Resultados (${searchResults.length})`
                      : 'Sugestões em destaque'}
                  </span>
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
                    >
                      Limpar
                    </button>
                  )}
                </div>

                {searchResults.length === 0 ? (
                  <p className="rounded-2xl bg-blush-50 px-4 py-5 text-center text-sm text-ink-soft">
                    Nenhum produto encontrado para &ldquo;{searchQuery}&rdquo;. Tente buscar por
                    batom, gloss, sérum, delineador ou iluminador.
                  </p>
                ) : (
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {searchResults.map((product) => (
                      <Link
                        key={product.id}
                        href={`/produto/${product.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-blush-100"
                      >
                        <div className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-blush-200/70">
                          <img
                            src={product.imageOriginal}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-gold truncate">
                            {product.brand} · {product.category}
                          </p>
                          <p className="text-[13px] font-semibold text-ink truncate">
                            {product.name}
                          </p>
                          <p className="text-[13px] font-extrabold text-plum mt-0.5">
                            {formatBRL(product.price)}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Drawer de menu mobile via Portal (acima do header e da pílula inferior) */}
      {drawerMounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
          >
            <div
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                'absolute inset-0 bg-plum/45 backdrop-blur-[2px] transition-opacity duration-300',
                drawerVisible ? 'opacity-100' : 'opacity-0'
              )}
            />
            <aside
              className={cn(
                'relative flex h-full w-[86%] max-w-[320px] flex-col bg-pearl lumina-shadow-lg will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                drawerVisible ? 'translate-x-0' : '-translate-x-full'
              )}
            >
              <div className="flex items-center justify-between border-b border-rose-gold/12 px-5 py-4 shrink-0">
                <div className="flex flex-col leading-none">
                  <span className="font-serif text-2xl font-semibold tracking-[0.14em] text-ink">
                    LUMINÁ
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-rose-gold mt-0.5">
                    Beauty &amp; Accessories
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Fechar menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush-100 text-ink hover:bg-blush-200 cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain touch-pan-y lumina-scroll px-5 py-5 space-y-6">
                <div className="flex flex-col gap-1">
                  {[
                    { href: '/', label: 'Início' },
                    { href: '/catalogo', label: 'Catálogo completo' },
                    { href: '/promocoes', label: 'Promoções' },
                    { href: '/feedbacks', label: 'Feedbacks' },
                    { href: '/sobre', label: 'Sobre a LUMINÁ' },
                    { href: '/contato', label: 'Contato' },
                  ].map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                        pathname === link.href
                          ? 'bg-blush-100 text-rose-500'
                          : 'text-ink hover:bg-blush-50'
                      )}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>

                <div>
                  <p className="mb-2 px-3 text-[11px] font-extrabold uppercase tracking-[0.16em] text-rose-gold">
                    Categorias
                  </p>
                  <div className="flex flex-col gap-0.5">
                    {categoriesWithCount.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/categoria/${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-blush-100"
                      >
                        <span>{cat.name}</span>
                        <span className="rounded-full bg-blush-100 px-2 py-0.5 text-[11px] font-bold text-rose-gold">
                          {cat.count}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-rose-gold/12 p-4 pb-[calc(16px+env(safe-area-inset-bottom))] grid grid-cols-2 gap-2 shrink-0 bg-pearl">
                <Link
                  href="/minha-conta/favoritos"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-full bg-blush-100 py-2.5 text-xs font-bold text-ink"
                >
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                  Favoritos ({hydrated ? favorites.length : 0})
                </Link>
                <Link
                  href={hydrated && customerSession ? '/minha-conta' : '/entrar'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-full bg-plum py-2.5 text-xs font-bold text-pearl"
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  {hydrated && customerSession ? 'Minha conta' : 'Entrar'}
                </Link>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </>
  );
}
