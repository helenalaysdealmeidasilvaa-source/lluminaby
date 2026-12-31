'use client';

import React from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn } from '@/lib/format';

export function ToastViewport() {
  const { toast, dismissToast } = useLuminaStore();

  if (!toast) return null;

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'warning'
        ? AlertTriangle
        : toast.type === 'error'
          ? XCircle
          : Info;

  const iconColor =
    toast.type === 'success'
      ? 'text-success'
      : toast.type === 'warning'
        ? 'text-warning'
        : toast.type === 'error'
          ? 'text-danger'
          : 'text-rose-500';

  return (
    <div
      className="fixed bottom-20 left-4 right-4 z-[90] flex justify-center pointer-events-none md:bottom-6 md:left-auto md:right-6 md:justify-end"
      role="status"
      aria-live="polite"
    >
      <div
        key={toast.id}
        className={cn(
          'pointer-events-auto animate-lumina-fade-up flex items-center gap-3 rounded-full bg-pearl px-4 py-3 text-sm text-ink lumina-shadow-lg lumina-border-rose max-w-md w-full md:w-auto'
        )}
      >
        <Icon className={cn('h-4 w-4 shrink-0', iconColor)} aria-hidden="true" />
        <p className="flex-1 text-[13px] font-medium leading-snug text-ink">
          {toast.message}
        </p>
        {toast.action && (
          <button
            type="button"
            onClick={toast.action.onClick}
            className="shrink-0 rounded-full bg-blush-100 px-3 py-1 text-xs font-bold text-rose-500 transition-colors hover:bg-blush-200 cursor-pointer"
          >
            {toast.action.label}
          </button>
        )}
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Fechar aviso"
          className="shrink-0 rounded-full p-1 text-ink-soft transition-colors hover:bg-blush-100 hover:text-ink cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
