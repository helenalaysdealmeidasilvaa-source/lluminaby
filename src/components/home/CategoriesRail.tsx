'use client';

import React, { useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Eye,
  Gem,
  Heart,
  Palette,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { DEMO_CATEGORIES } from '@/data/demo-data';
import { useLuminaStore } from '@/context/LuminaStoreContext';

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  pele: Sparkles,
  skincare: Droplets,
  olhos: Eye,
  labios: Heart,
  sobrancelhas: Wand2,
  maquiagem: Palette,
  acessorios: Gem,
};

export function CategoriesRail() {
  const { products } = useLuminaStore();
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  }>({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  const categories = useMemo(() => {
    const active = products.filter((p) => p.isActive);
    return DEMO_CATEGORIES.map((cat) => ({
      ...cat,
      count: active.filter((p) => p.categorySlug === cat.slug).length,
    }));
  }, [products]);

  const scrollByAmount = (dir: -1 | 1) => {
    trackRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !trackRef.current) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX,
      scrollLeft: trackRef.current.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDown || !trackRef.current) return;
    const dx = e.pageX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) dragStateRef.current.moved = true;
    trackRef.current.scrollLeft = dragStateRef.current.scrollLeft - dx;
  };

  const handlePointerUp = () => {
    dragStateRef.current.isDown = false;
  };

  return (
    <section
      aria-labelledby="categorias-heading"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Navegue por categoria
          </p>
          <h2
            id="categorias-heading"
            className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink"
          >
            Encontre seu <em className="italic font-medium">favorito</em>
          </h2>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label="Ver categorias anteriores"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-pearl text-ink lumina-border-rose transition-colors hover:bg-blush-100 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label="Ver próximas categorias"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-pearl text-ink lumina-border-rose transition-colors hover:bg-blush-100 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="lumina-scroll flex gap-3 sm:gap-4 overflow-x-auto pb-3 snap-x snap-mandatory cursor-grab active:cursor-grabbing select-none"
      >
        {categories.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.slug] ?? Sparkles;
          return (
            <Link
              key={cat.slug}
              href={`/categoria/${cat.slug}`}
              onClick={(e) => {
                if (dragStateRef.current.moved) {
                  e.preventDefault();
                  dragStateRef.current.moved = false;
                }
              }}
              draggable={false}
              className="lumina-card group flex min-w-[144px] sm:min-w-[168px] shrink-0 snap-start flex-col items-center justify-center gap-3 px-4 py-6 text-center transition-all duration-300 hover:-translate-y-1 hover:border-rose-gold/45 hover:bg-blush-100/65"
            >
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-blush-100 text-rose-gold transition-transform duration-300 group-hover:scale-105 group-hover:bg-pearl group-hover:text-rose-500 lumina-border-rose-soft">
                <Icon className="h-6 w-6 stroke-[1.6]" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">{cat.name}</p>
                <p className="mt-0.5 text-[11px] font-semibold text-ink-soft">
                  {cat.count} {cat.count === 1 ? 'produto' : 'produtos'}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
