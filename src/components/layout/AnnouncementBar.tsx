'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';

export function AnnouncementBar() {
  const { storeSettings } = useLuminaStore();

  const text = storeSettings.announcementText?.trim();
  if (!text) return null;

  return (
    <div className="bg-plum text-pearl px-4 py-2 text-center">
      <p className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-[11px] sm:text-xs font-semibold tracking-[0.08em]">
        <Sparkles className="h-3 w-3 shrink-0 text-gold-light" aria-hidden="true" />
        <span className="truncate">{text}</span>
        <span className="hidden sm:inline text-gold-light/80">·</span>
        <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-[0.14em] text-gold-light">
          Cupom demo: LUMINA10
        </span>
      </p>
    </div>
  );
}
