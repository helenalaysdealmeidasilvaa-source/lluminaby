'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';

export function AnnouncementBar() {
  const { storeSettings } = useLuminaStore();

  const text =
    storeSettings.announcementText?.trim() || 'Um toque de magia em cada detalhe';

  return (
    <div className="bg-[#4A1C2B] lg:bg-plum text-pearl px-4 py-1.5 lg:py-2 text-center">
      <p className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-[11px] lg:text-xs font-semibold tracking-[0.08em]">
        <Sparkles className="h-3 w-3 shrink-0 text-gold-light" aria-hidden="true" />
        <span className="truncate">{text}</span>
      </p>
    </div>
  );
}
