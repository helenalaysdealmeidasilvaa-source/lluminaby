'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/format';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  items: FaqItem[];
  defaultOpenId?: string;
}

export function FaqAccordion({ items, defaultOpenId }: FaqAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? items[0]?.id ?? null);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div
            key={item.id}
            className={cn(
              'lumina-card overflow-hidden transition-colors',
              isOpen && 'border-rose-gold/35 bg-pearl'
            )}
          >
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer min-h-[56px]"
            >
              <span className="text-sm sm:text-[15px] font-bold text-ink">
                {item.question}
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-rose-gold transition-transform duration-200',
                  isOpen && 'rotate-180 text-rose-500'
                )}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="border-t border-rose-gold/12 px-5 pb-4 pt-3 text-sm leading-relaxed text-ink-soft">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
