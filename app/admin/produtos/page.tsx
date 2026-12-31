'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Copy,
  Edit3,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import {
  ProductFormModal,
  ProductFormPayload,
} from '@/components/admin/ProductFormModal';
import { cn, formatBRL, normalizeText } from '@/lib/format';
import { getEffectivePrice } from '@/lib/pricing';
import { Product } from '@/types/lumina';

function AdminProdutosContent() {
  const searchParams = useSearchParams();
  const {
    hydrated,
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    duplicateProduct,
    adjustStock,
  } = useLuminaStore();

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<
    'todos' | 'ativos' | 'inativos' | 'baixo'
  >('todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [inlinePrices, setInlinePrices] = useState<Record<string, string>>({});

  useEffect(() => {
    if (searchParams.get('novo') === '1') {
      setEditingProduct(null);
      setModalOpen(true);
    }
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    const term = normalizeText(query);
    return products.filter((p) => {
      if (filterMode === 'ativos' && !p.isActive) return false;
      if (filterMode === 'inativos' && p.isActive) return false;
      if (filterMode === 'baixo' && p.stock > p.lowStockThreshold) return false;
      if (term) {
        const hay = normalizeText(`${p.name} ${p.brand} ${p.category}`);
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [products, query, filterMode]);

  const handleOpenNew = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleSaveModal = (
    payload: ProductFormPayload,
    existingId?: string
  ) => {
    if (existingId) {
      updateProduct(existingId, payload);
    } else {
      addProduct(payload);
    }
    setModalOpen(false);
    setEditingProduct(null);
  };

  const handleInlinePriceCommit = (product: Product) => {
    const draft = inlinePrices[product.id];
    if (draft === undefined) return;
    const parsed = Number(draft.replace(',', '.'));
    if (Number.isFinite(parsed) && parsed > 0 && parsed !== product.price) {
      updateProduct(product.id, { price: Number(parsed.toFixed(2)) });
    }
    setInlinePrices((prev) => {
      const next = { ...prev };
      delete next[product.id];
      return next;
    });
  };

  const handleDelete = (product: Product) => {
    if (
      window.confirm(
        `Remover "${product.name}" do catálogo? Esta ação pode ser revertida apenas restaurando a demo.`
      )
    ) {
      deleteProduct(product.id);
      if (editingProduct?.id === product.id) {
        setModalOpen(false);
        setEditingProduct(null);
      }
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl py-10 text-sm text-ink-soft">
        Carregando produtos...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Catálogo da loja ({products.length})
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink">
            Gestão de Produtos
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Edite preço e estoque direto na linha — tudo atualiza na hora na
            Home e no catálogo.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="inline-flex h-11 shrink-0 self-start sm:self-auto items-center gap-2 rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo Produto
        </button>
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
            placeholder="Buscar produto por nome, marca ou categoria..."
            className="h-11 w-full rounded-full bg-blush-50 pl-11 pr-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'ativos', label: 'Ativos' },
              { id: 'inativos', label: 'Inativos' },
              { id: 'baixo', label: 'Estoque baixo' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilterMode(item.id)}
              className={cn(
                'rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer',
                filterMode === item.id
                  ? 'bg-plum text-pearl'
                  : 'bg-blush-50 text-ink-soft hover:bg-blush-100 hover:text-ink'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista responsiva */}
      {filteredProducts.length === 0 ? (
        <div className="lumina-card p-10 text-center text-sm text-ink-soft">
          Nenhum produto encontrado com esses filtros.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((product) => {
            const hasVariants = product.variants.length > 0;
            const lowStock =
              product.stock > 0 && product.stock <= product.lowStockThreshold;
            const outOfStock = product.stock === 0;
            const priceValue =
              inlinePrices[product.id] !== undefined
                ? inlinePrices[product.id]
                : String(product.price);

            return (
              <article
                key={product.id}
                className={cn(
                  'lumina-card p-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between',
                  !product.isActive && 'opacity-70 bg-blush-50/70'
                )}
              >
                {/* Identidade */}
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <img
                    src={product.imageOriginal || product.imageCutout}
                    alt={product.name}
                    className="h-16 w-14 rounded-xl object-cover bg-blush-100 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-gold">
                        {product.brand} · {product.category}
                      </span>
                      {product.isFeaturedHero && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-plum/10 px-2 py-0.5 text-[10px] font-extrabold text-plum">
                          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                          Hero
                        </span>
                      )}
                      {product.necessaireGroup && (
                        <span className="rounded-full bg-blush-200/80 px-2 py-0.5 text-[10px] font-bold text-ink">
                          Nécessaire: {product.necessaireGroup}
                        </span>
                      )}
                      {outOfStock && (
                        <span className="rounded-full bg-danger/12 px-2 py-0.5 text-[10px] font-extrabold text-danger">
                          Esgotado
                        </span>
                      )}
                      {lowStock && (
                        <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-extrabold text-warning">
                          Estoque baixo
                        </span>
                      )}
                    </div>
                    <h2 className="mt-0.5 text-sm font-bold text-ink truncate">
                      {product.name}
                    </h2>
                    <p className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs text-ink-soft">
                      {(() => {
                        const pp = getEffectivePrice(product);
                        if (pp.isOnSale) {
                          return (
                            <>
                              <span className="line-through text-ink-soft/75 whitespace-nowrap tabular-nums">
                                {formatBRL(pp.originalPrice)}
                              </span>
                              <strong className="text-rose-500 whitespace-nowrap tabular-nums">
                                {formatBRL(pp.currentPrice)}
                              </strong>
                              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-extrabold text-pearl whitespace-nowrap tabular-nums shrink-0">
                                -{pp.discountPercent}%
                              </span>
                            </>
                          );
                        }
                        return (
                          <>
                            Atual:{' '}
                            <strong className="text-plum whitespace-nowrap tabular-nums">
                              {formatBRL(product.price)}
                            </strong>
                          </>
                        );
                      })()}
                      {hasVariants ? ` · ${product.variants.length} tons` : ''}
                    </p>
                  </div>
                </div>

                {/* Edição inline + ações */}
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {/* Preço inline */}
                  <div className="flex items-center gap-1.5">
                    <label
                      htmlFor={`price-${product.id}`}
                      className="text-[11px] font-bold text-ink-soft"
                    >
                      R$
                    </label>
                    <input
                      id={`price-${product.id}`}
                      type="number"
                      step="0.01"
                      min="0"
                      value={priceValue}
                      onChange={(e) =>
                        setInlinePrices((prev) => ({
                          ...prev,
                          [product.id]: e.target.value,
                        }))
                      }
                      onBlur={() => handleInlinePriceCommit(product)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      aria-label={`Preço de ${product.name}`}
                      className="h-9 w-24 rounded-full bg-blush-50 px-3 text-xs font-extrabold text-plum lumina-border-rose focus:bg-pearl focus:outline-none"
                    />
                  </div>

                  {/* Estoque inline */}
                  {hasVariants ? (
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(product)}
                      className="rounded-full bg-blush-100 px-3 py-2 text-[11px] font-bold text-ink hover:bg-blush-200 cursor-pointer"
                    >
                      Estoque: {product.stock} (por tom)
                    </button>
                  ) : (
                    <div className="inline-flex items-center rounded-full bg-blush-50 p-0.5 lumina-border-rose-soft">
                      <button
                        type="button"
                        onClick={() =>
                          adjustStock(
                            product.id,
                            null,
                            Math.max(0, product.stock - 1)
                          )
                        }
                        aria-label={`Diminuir estoque de ${product.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink hover:bg-pearl cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-[28px] text-center text-xs font-extrabold text-ink">
                        {product.stock}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          adjustStock(product.id, null, product.stock + 1)
                        }
                        aria-label={`Aumentar estoque de ${product.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink hover:bg-pearl cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  {/* Toggle ativo */}
                  <button
                    type="button"
                    onClick={() =>
                      updateProduct(product.id, { isActive: !product.isActive })
                    }
                    className={cn(
                      'rounded-full px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors',
                      product.isActive
                        ? 'bg-success/12 text-success'
                        : 'bg-blush-200 text-ink-soft'
                    )}
                  >
                    {product.isActive ? 'Ativo' : 'Inativo'}
                  </button>

                  {/* Ações */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(product)}
                      aria-label={`Editar ${product.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-blush-100 text-ink hover:bg-plum hover:text-pearl cursor-pointer transition-colors"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateProduct(product.id)}
                      aria-label={`Duplicar ${product.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-blush-50 text-ink-soft hover:bg-blush-200 hover:text-ink cursor-pointer"
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(product)}
                      aria-label={`Excluir ${product.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-danger/10 hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => {
            setModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={handleSaveModal}
          onDuplicate={(id) => {
            duplicateProduct(id);
            setModalOpen(false);
            setEditingProduct(null);
          }}
          onDelete={(id) => {
            const target = products.find((p) => p.id === id);
            if (target) handleDelete(target);
          }}
        />
      )}
    </div>
  );
}

export default function AdminProdutosPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl py-10 text-sm text-ink-soft">
          Carregando produtos...
        </div>
      }
    >
      <AdminProdutosContent />
    </Suspense>
  );
}
