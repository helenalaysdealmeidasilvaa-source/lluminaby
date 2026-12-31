'use client';

import React from 'react';
import Link from 'next/link';
import { MapPin, Store } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { formatBRL } from '@/lib/format';

export default function EntregaPage() {
  const { storeSettings } = useLuminaStore();

  return (
    <div className="bg-blush-50 min-h-[70vh] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
            Central de ajuda
          </p>
          <h1 className="mt-1 font-serif text-4xl sm:text-5xl font-semibold text-ink">
            Entrega e <em className="italic font-medium">retirada</em>
          </h1>
        </div>

        <div className="lumina-card p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-ink-soft">
          <p className="text-base text-ink font-semibold">
            {storeSettings.deliveryPolicy}
          </p>

          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <div className="rounded-2xl bg-blush-50 p-4 lumina-border-rose-soft space-y-1.5">
              <MapPin className="h-5 w-5 text-rose-gold" aria-hidden="true" />
              <h2 className="text-sm font-bold text-ink">Entrega local</h2>
              <p className="text-xs">
                Status:{' '}
                <strong>
                  {storeSettings.deliveryEnabled ? 'Disponível' : 'Indisponível no momento'}
                </strong>
              </p>
              <p className="text-xs">
                Taxa:{' '}
                <strong>
                  {storeSettings.deliveryFee !== null
                    ? formatBRL(storeSettings.deliveryFee)
                    : 'Confirmada pelo WhatsApp'}
                </strong>
              </p>
              {storeSettings.freeDeliveryThreshold !== null && (
                <p className="text-xs text-success font-semibold">
                  Entrega grátis a partir de{' '}
                  {formatBRL(storeSettings.freeDeliveryThreshold)}
                </p>
              )}
            </div>

            <div className="rounded-2xl bg-blush-50 p-4 lumina-border-rose-soft space-y-1.5">
              <Store className="h-5 w-5 text-rose-gold" aria-hidden="true" />
              <h2 className="text-sm font-bold text-ink">Retirada local</h2>
              <p className="text-xs">
                Status:{' '}
                <strong>
                  {storeSettings.pickupEnabled ? 'Disponível' : 'Indisponível no momento'}
                </strong>
              </p>
              <p className="text-xs">
                Custo: <strong>Grátis</strong>
              </p>
              <p className="text-xs">
                Local e horário combinados após confirmação do pedido.
              </p>
            </div>
          </div>

          <p className="pt-2 text-xs">
            Cidade/área atendida: <strong>{storeSettings.city}</strong> · Horário:{' '}
            <strong>{storeSettings.businessHours}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/catalogo"
            className="inline-flex h-11 items-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
          >
            Ver catálogo
          </Link>
          <Link
            href="/ajuda/perguntas-frequentes"
            className="inline-flex h-11 items-center rounded-full border border-rose-gold/30 bg-pearl px-6 text-xs font-bold uppercase tracking-wider text-ink hover:bg-blush-100"
          >
            Perguntas frequentes
          </Link>
        </div>
      </div>
    </div>
  );
}
