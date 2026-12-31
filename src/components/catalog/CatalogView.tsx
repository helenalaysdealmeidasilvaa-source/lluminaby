'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { DEMO_CATEGORIES } from '@/data/demo-data';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { ProductCard } from '@/components/product/ProductCard';
import { cn, formatBRL, normalizeText } from '@/lib/format';
import { getEffectivePrice } from '@/lib/pricing';

type SortOption =
  | 'relevancia'
  | 'mais_vendidos'
  | 'novidades'
  | 'menor_preco'
  | 'maior_preco'
  | 'melhor_avaliacao';

interface CatalogViewProps {
  lockedCategorySlug?: string;
  defaultPromoOnly?: boolean;
  heading?: React.ReactNode;
  subheading?: string;
}

export function CatalogView({
  lockedCategorySlug,
  defaultPromoOnly = false,
  heading,
  subheading,
}: CatalogViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { products, reviews } = useLuminaStore();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const q = searchParams.get('q') ?? '';
  const urlCategory = searchParams.get('categoria') ?? '';
  const brand = searchParams.get('marca') ?? '';
  const minParam = searchParams.get('min') ?? '';
  const maxParam = searchParams.get('max') ?? '';
  const onlyAvailable = searchParams.get('disponivel') === '1';
  const onlyPromo =
    defaultPromoOnly || searchParams.get('promocao') === '1';
  const sort = (searchParams.get('sort') as SortOption) || 'relevancia';

  const activeCategory = lockedCategorySlug || urlCategory;

  const [searchDraft, setSearchDraft] = useState(q);
  const [minDraft, setMinDraft] = useState(minParam);
  const [maxDraft, setMaxDraft] = useState(maxParam);

  // Sincroniza rascunho quando URL muda externamente (ex.: busca no header)
  React.useEffect(() => {
    setSearchDraft(q);
  }, [q]);
  React.useEffect(() => {
    setMinDraft(minParam);
  }, [minParam]);
  React.useEffect(() => {
    setMaxDraft(maxParam);
  }, [maxParam]);

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === '') {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const clearAllFilters = () => {
    setSearchDraft('');
    setMinDraft('');
    setMaxDraft('');
    if (defaultPromoOnly) {
      router.replace('/promocoes', { scroll: false });
    } else {
      router.replace(pathname, { scroll: false });
    }
  };

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive),
    [products]
  );

  const hasAnyActivePromo = useMemo(
    () => activeProducts.some((p) => getEffectivePrice(p).isOnSale),
    [activeProducts]
  );

  // Médias de avaliação por produto (apenas aprovadas)
  const ratingsByProduct = useMemo(() => {
    const map: Record<string, { sum: number; count: number }> = {};
    for (const r of reviews) {
      if (r.status !== 'aprovada' || !r.productId) continue;
      if (!map[r.productId]) map[r.productId] = { sum: 0, count: 0 };
      map[r.productId].sum += r.rating;
      map[r.productId].count += 1;
    }
    return map;
  }, [reviews]);

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    for (const p of activeProducts) {
      if (p.brand && p.brand !== '[CONFIRMAR]') set.add(p.brand);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [activeProducts]);

  // Autocomplete
  const autocompleteItems = useMemo(() => {
    const term = normalizeText(searchDraft);
    if (!term) return [];
    return activeProducts
      .filter((p) => {
        const hay = normalizeText(`${p.name} ${p.brand} ${p.category}`);
        return hay.includes(term);
      })
      .slice(0, 5);
  }, [activeProducts, searchDraft]);

  // Filtragem e ordenação
  const filteredProducts = useMemo(() => {
    const term = normalizeText(q);
    const minVal = minParam ? Number(minParam) : null;
    const maxVal = maxParam ? Number(maxParam) : null;

    const result = activeProducts.filter((p) => {
      if (activeCategory && p.categorySlug !== activeCategory) return false;
      if (brand && normalizeText(p.brand) !== normalizeText(brand)) return false;
      if (onlyAvailable && p.stock <= 0) return false;
      if (onlyPromo) {
        if (!getEffectivePrice(p).isOnSale) return false;
      }
      const effPrice = getEffectivePrice(p).currentPrice;
      if (minVal !== null && Number.isFinite(minVal) && effPrice < minVal) return false;
      if (maxVal !== null && Number.isFinite(maxVal) && effPrice > maxVal) return false;
      if (term) {
        const hay = normalizeText(
          `${p.name} ${p.brand} ${p.category} ${p.shortDescription}`
        );
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    const sorted = [...result];
    switch (sort) {
      case 'mais_vendidos':
        sorted.sort(
          (a, b) =>
            Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)) ||
            Number(b.badge === 'Favorito') - Number(a.badge === 'Favorito')
        );
        break;
      case 'novidades':
        sorted.sort(
          (a, b) =>
            Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)) ||
            Number(b.badge === 'Novo') - Number(a.badge === 'Novo')
        );
        break;
      case 'menor_preco':
        sorted.sort(
          (a, b) =>
            getEffectivePrice(a).currentPrice - getEffectivePrice(b).currentPrice
        );
        break;
      case 'maior_preco':
        sorted.sort(
          (a, b) =>
            getEffectivePrice(b).currentPrice - getEffectivePrice(a).currentPrice
        );
        break;
      case 'melhor_avaliacao':
        sorted.sort((a, b) => {
          const ra = ratingsByProduct[a.id];
          const rb = ratingsByProduct[b.id];
          const avgA = ra ? ra.sum / ra.count : 0;
          const avgB = rb ? rb.sum / rb.count : 0;
          return avgB - avgA || (rb?.count ?? 0) - (ra?.count ?? 0);
        });
        break;
      default:
        // Relevância: destaques primeiro, esgotados por último
        sorted.sort(
          (a, b) =>
            Number(b.stock > 0) - Number(a.stock > 0) ||
            Number(b.isFeaturedHero) - Number(a.isFeaturedHero) ||
            Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller))
        );
    }

    return sorted;
  }, [
    activeProducts,
    activeCategory,
    brand,
    onlyAvailable,
    onlyPromo,
    minParam,
    maxParam,
    q,
    sort,
    ratingsByProduct,
  ]);

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (q) {
    activeChips.push({
      key: 'q',
      label: `Busca: "${q}"`,
      onRemove: () => updateParams({ q: null }),
    });
  }
  if (!lockedCategorySlug && urlCategory) {
    const catName =
      DEMO_CATEGORIES.find((c) => c.slug === urlCategory)?.name ?? urlCategory;
    activeChips.push({
      key: 'categoria',
      label: `Categoria: ${catName}`,
      onRemove: () => updateParams({ categoria: null }),
    });
  }
  if (brand) {
    activeChips.push({
      key: 'marca',
      label: `Marca: ${brand}`,
      onRemove: () => updateParams({ marca: null }),
    });
  }
  if (minParam) {
    activeChips.push({
      key: 'min',
      label: `Mín: ${formatBRL(Number(minParam))}`,
      onRemove: () => updateParams({ min: null }),
    });
  }
  if (maxParam) {
    activeChips.push({
      key: 'max',
      label: `Máx: ${formatBRL(Number(maxParam))}`,
      onRemove: () => updateParams({ max: null }),
    });
  }
  if (onlyAvailable) {
    activeChips.push({
      key: 'disponivel',
      label: 'Apenas disponíveis',
      onRemove: () => updateParams({ disponivel: null }),
    });
  }
  if (!defaultPromoOnly && searchParams.get('promocao') === '1') {
    activeChips.push({
      key: 'promocao',
      label: 'Apenas promoções',
      onRemove: () => updateParams({ promocao: null }),
    });
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    updateParams({ q: searchDraft.trim() || null });
  };

  const applyPriceRange = () => {
    updateParams({
      min: minDraft.trim() || null,
      max: maxDraft.trim() || null,
    });
  };

  const renderFilterControls = () => (
    <div className="space-y-6">
      {/* Categorias (apenas se não estiver travada em /categoria/[slug]) */}
      {!lockedCategorySlug && (
        <div>
          <h3 className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-rose-gold">
            Categorias
          </h3>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => updateParams({ categoria: null })}
              className={cn(
                'flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                !urlCategory
                  ? 'bg-blush-200/80 font-bold text-plum'
                  : 'text-ink-soft hover:bg-blush-100 hover:text-ink'
              )}
            >
              <span>Todas</span>
              <span className="text-xs font-bold">{activeProducts.length}</span>
            </button>
            {DEMO_CATEGORIES.map((cat) => {
              const count = activeProducts.filter(
                (p) => p.categorySlug === cat.slug
              ).length;
              const selected = urlCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() =>
                    updateParams({ categoria: selected ? null : cat.slug })
                  }
                  className={cn(
                    'flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                    selected
                      ? 'bg-blush-200/80 font-bold text-plum'
                      : 'text-ink-soft hover:bg-blush-100 hover:text-ink'
                  )}
                >
                  <span>{cat.name}</span>
                  <span className="text-xs font-bold">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Marcas */}
      {availableBrands.length > 0 && (
        <div>
          <h3 className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-rose-gold">
            Marcas
          </h3>
          <div className="flex flex-col gap-1">
            {availableBrands.map((b) => {
              const selected = normalizeText(brand) === normalizeText(b);
              return (
                <label
                  key={b}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm text-ink hover:bg-blush-100"
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => updateParams({ marca: selected ? null : b })}
                    className="h-4 w-4 accent-plum"
                  />
                  <span className="truncate">{b}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Faixa de preço */}
      <div>
        <h3 className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-rose-gold">
          Faixa de preço (R$)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            step="1"
            value={minDraft}
            onChange={(e) => setMinDraft(e.target.value)}
            placeholder="Mín."
            aria-label="Preço mínimo"
            className="h-10 w-full rounded-full bg-blush-50 px-3 text-xs font-semibold text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
          />
          <input
            type="number"
            min={0}
            step="1"
            value={maxDraft}
            onChange={(e) => setMaxDraft(e.target.value)}
            placeholder="Máx."
            aria-label="Preço máximo"
            className="h-10 w-full rounded-full bg-blush-50 px-3 text-xs font-semibold text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={applyPriceRange}
          className="mt-2 h-9 w-full rounded-full bg-blush-100 text-xs font-bold text-ink transition-colors hover:bg-blush-200 cursor-pointer"
        >
          Aplicar preço
        </button>
      </div>

      {/* Toggles */}
      <div className="space-y-2 border-t border-rose-gold/12 pt-4">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={() =>
              updateParams({ disponivel: onlyAvailable ? null : '1' })
            }
            className="h-4 w-4 accent-plum"
          />
          <span>Apenas disponíveis</span>
        </label>
        {!defaultPromoOnly && hasAnyActivePromo && (
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={onlyPromo}
              onChange={() =>
                updateParams({ promocao: onlyPromo ? null : '1' })
              }
              className="h-4 w-4 accent-plum"
            />
            <span>Promoções</span>
          </label>
        )}
      </div>

      {activeChips.length > 0 && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full rounded-full border border-rose-gold/30 py-2 text-xs font-bold text-rose-500 transition-colors hover:bg-blush-100 cursor-pointer"
        >
          Limpar todos os filtros
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Cabeçalho */}
      {(heading || subheading) && (
        <div className="mb-8">
          {heading}
          {subheading && (
            <p className="mt-2 max-w-2xl text-sm text-ink-soft">{subheading}</p>
          )}
        </div>
      )}

      {/* Busca com autocomplete */}
      <div className="relative mb-6 max-w-2xl">
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-4 h-4 w-4 text-rose-gold"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchDraft}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
            onChange={(e) => setSearchDraft(e.target.value)}
            placeholder="Buscar por nome, marca ou categoria..."
            aria-label="Buscar produtos no catálogo"
            className="h-12 w-full rounded-full bg-pearl pl-11 pr-28 text-sm text-ink placeholder:text-ink-soft/70 lumina-border-rose focus:outline-none focus:ring-2 focus:ring-rose-500/30"
          />
          {searchDraft && (
            <button
              type="button"
              onClick={() => {
                setSearchDraft('');
                updateParams({ q: null });
              }}
              aria-label="Limpar busca"
              className="absolute right-[84px] inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-blush-100 hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="submit"
            className="absolute right-1.5 h-9 rounded-full bg-plum px-4 text-xs font-bold text-pearl transition-colors hover:bg-ink cursor-pointer"
          >
            Buscar
          </button>
        </form>

        {searchFocused && autocompleteItems.length > 0 && (
          <div className="animate-lumina-fade-up absolute inset-x-0 top-full z-30 mt-2 rounded-[22px] bg-pearl p-2 lumina-shadow-lg lumina-border-rose">
            {autocompleteItems.map((item) => (
              <Link
                key={item.id}
                href={`/produto/${item.slug}`}
                className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-blush-100"
              >
                <img
                  src={item.imageOriginal}
                  alt={item.name}
                  className="h-11 w-10 rounded-lg object-cover bg-blush-100 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-rose-gold truncate">
                    {item.brand} · {item.category}
                  </p>
                  <p className="text-xs font-semibold text-ink truncate">
                    {item.name}
                  </p>
                </div>
                <span className="text-xs font-extrabold text-plum shrink-0 whitespace-nowrap tabular-nums">
                  {formatBRL(getEffectivePrice(item).currentPrice)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Layout principal: sidebar desktop + grade */}
      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="lumina-card sticky top-24 p-5">
            {renderFilterControls()}
          </div>
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {/* Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-pearl px-4 text-xs font-bold text-ink lumina-border-rose lg:hidden cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-rose-gold" aria-hidden="true" />
                Filtros
                {activeChips.length > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-plum px-1 text-[10px] font-extrabold text-pearl">
                    {activeChips.length}
                  </span>
                )}
              </button>
              <p className="text-xs sm:text-sm font-semibold text-ink-soft">
                <strong className="font-extrabold text-ink">
                  {filteredProducts.length}
                </strong>{' '}
                {filteredProducts.length === 1
                  ? 'produto encontrado'
                  : 'produtos encontrados'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="catalog-sort"
                className="hidden sm:inline text-xs font-bold text-ink-soft"
              >
                Ordenar:
              </label>
              <select
                id="catalog-sort"
                value={sort}
                onChange={(e) =>
                  updateParams({
                    sort: e.target.value === 'relevancia' ? null : e.target.value,
                  })
                }
                className="min-h-[40px] rounded-full bg-pearl px-4 py-2 text-xs leading-normal font-bold text-ink lumina-border-rose focus:outline-none cursor-pointer"
              >
                <option value="relevancia">Relevância</option>
                <option value="mais_vendidos">Mais vendidos</option>
                <option value="novidades">Novidades</option>
                <option value="menor_preco">Menor preço</option>
                <option value="maior_preco">Maior preço</option>
                <option value="melhor_avaliacao">Melhor avaliação</option>
              </select>
            </div>
          </div>

          {/* Chips de filtros ativos */}
          {activeChips.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full bg-blush-100 px-3 py-1.5 text-xs font-bold text-plum lumina-border-rose-soft transition-colors hover:bg-blush-200 cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-bold text-rose-500 hover:underline px-2 cursor-pointer"
              >
                Limpar filtros
              </button>
            </div>
          )}

          {/* Grade de produtos ou estado vazio */}
          {filteredProducts.length === 0 ? (
            <div className="lumina-card flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-blush-100 text-rose-gold mb-4">
                <Sparkles className="h-7 w-7" aria-hidden="true" />
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                Nenhum produto encontrado
              </h3>
              <p className="mt-2 max-w-md text-sm text-ink-soft">
                {defaultPromoOnly
                  ? 'No momento não há produtos em promoção cadastrados. Volte para conferir as novidades ou explore o catálogo completo.'
                  : 'Tente remover algum filtro ou buscar por outro termo como gloss, sérum, delineador ou iluminador.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {activeChips.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="inline-flex h-11 items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
                  >
                    Limpar filtros
                  </button>
                )}
                <Link
                  href="/catalogo"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-rose-gold/30 bg-pearl px-6 text-xs font-bold uppercase tracking-wider text-ink hover:bg-blush-100"
                >
                  Ver todos os produtos
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Drawer mobile de filtros */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filtros do catálogo"
        >
          <div
            className="animate-overlay-in absolute inset-0 bg-plum/35 backdrop-blur-[2px]"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <aside className="animate-drawer-in relative flex h-full w-[88%] max-w-[340px] flex-col bg-pearl lumina-shadow-lg">
            <div className="flex items-center justify-between border-b border-rose-gold/15 px-5 py-4">
              <h2 className="font-serif text-2xl font-semibold text-ink">
                Filtros
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Fechar filtros"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blush-50 text-ink cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto lumina-scroll px-5 py-5">
              {renderFilterControls()}
            </div>
            <div className="border-t border-rose-gold/15 p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex h-11 w-full items-center justify-center rounded-full bg-plum text-xs font-extrabold uppercase tracking-wider text-pearl cursor-pointer"
              >
                Ver {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'resultado' : 'resultados'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
