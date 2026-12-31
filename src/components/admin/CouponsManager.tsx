'use client';

import React, { useState } from 'react';
import { Plus, Tag, Trash2 } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { cn, formatBRL } from '@/lib/format';

export function CouponsManager() {
  const { coupons, upsertCoupon, toggleCoupon, deleteCoupon } =
    useLuminaStore();

  const [code, setCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState('10');
  const [minOrderValue, setMinOrderValue] = useState('50');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '');
    const pct = Number(discountPercent);
    const minVal = Number(minOrderValue) || 0;

    if (cleanCode.length < 3) {
      setError('O código do cupom precisa ter pelo menos 3 caracteres.');
      return;
    }
    if (!Number.isFinite(pct) || pct <= 0 || pct > 90) {
      setError('Informe um desconto entre 1% e 90%.');
      return;
    }

    setError(null);
    upsertCoupon({
      code: cleanCode,
      discountPercent: Math.round(pct),
      minOrderValue: Math.max(0, minVal),
      isActive: true,
    });
    setCode('');
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-2xl bg-blush-50/70 p-4 lumina-border-rose-soft sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-4">
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
            Código do cupom
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Ex: BEMVINDA15"
            className="h-10 w-full rounded-full bg-pearl px-3.5 text-xs font-extrabold uppercase tracking-wider text-ink lumina-border-rose focus:outline-none"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
            Desconto (%)
          </label>
          <input
            type="number"
            min="1"
            max="90"
            value={discountPercent}
            onChange={(e) => setDiscountPercent(e.target.value)}
            className="h-10 w-full rounded-full bg-pearl px-3.5 text-xs font-bold text-ink lumina-border-rose focus:outline-none"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft">
            Pedido mín. (R$)
          </label>
          <input
            type="number"
            min="0"
            value={minOrderValue}
            onChange={(e) => setMinOrderValue(e.target.value)}
            className="h-10 w-full rounded-full bg-pearl px-3.5 text-xs font-bold text-ink lumina-border-rose focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="sm:col-span-2 inline-flex h-10 items-center justify-center gap-1 rounded-full bg-plum px-4 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Criar
        </button>
        {error && (
          <p className="sm:col-span-12 text-xs font-bold text-danger">{error}</p>
        )}
      </form>

      {coupons.length === 0 ? (
        <p className="text-sm text-ink-soft">Nenhum cupom cadastrado.</p>
      ) : (
        <div className="space-y-2.5">
          {coupons.map((coupon) => (
            <div
              key={coupon.code}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-gold/15 bg-pearl px-4 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
                  <Tag className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-extrabold tracking-wider text-plum">
                    {coupon.code}
                  </p>
                  <p className="text-xs text-ink-soft">
                    {coupon.discountPercent}% OFF · Pedido mínimo{' '}
                    {formatBRL(coupon.minOrderValue)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleCoupon(coupon.code)}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors',
                    coupon.isActive
                      ? 'bg-success/12 text-success'
                      : 'bg-blush-200 text-ink-soft'
                  )}
                >
                  {coupon.isActive ? 'Ativo' : 'Inativo'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Excluir o cupom ${coupon.code}?`)) {
                      deleteCoupon(coupon.code);
                    }
                  }}
                  aria-label={`Excluir cupom ${coupon.code}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-danger/10 hover:text-danger cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
