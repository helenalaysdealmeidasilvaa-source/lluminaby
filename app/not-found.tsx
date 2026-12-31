'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Home, Search, Sparkles } from 'lucide-react';
import { DEMO_CATEGORIES } from '@/data/demo-data';

export default function NotFound() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/catalogo?q=${encodeURIComponent(trimmed)}` : '/catalogo');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-blush-50 px-4 py-16 text-center">
      <div className="lumina-card-lg mx-auto w-full max-w-xl p-8 sm:p-12 space-y-6">
        <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
          <Sparkles className="h-8 w-8" aria-hidden="true" />
        </span>

        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-rose-gold">
            Erro 404
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Página não encontrada
          </h1>
          <p className="text-sm text-ink-soft">
            O endereço que você procurou não existe ou foi movido. Use a busca
            abaixo ou escolha uma categoria para continuar.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-4 h-4 w-4 text-rose-gold"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar produto, marca ou categoria..."
            className="h-12 w-full rounded-full bg-blush-50 pl-11 pr-24 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none"
          />
          <button
            type="submit"
            className="absolute right-1.5 h-9 rounded-full bg-plum px-4 text-xs font-bold text-pearl hover:bg-ink cursor-pointer"
          >
            Buscar
          </button>
        </form>

        <div className="flex flex-wrap justify-center gap-2">
          {DEMO_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/categoria/${cat.slug}`}
              className="rounded-full bg-blush-100 px-3.5 py-1.5 text-xs font-bold text-ink transition-colors hover:bg-blush-200"
            >
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-plum px-7 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Voltar para a Home
          </Link>
        </div>
      </div>
    </div>
  );
}
