'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Heart, ShieldCheck, Sparkles } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';

export default function SobrePage() {
  const { storeSettings } = useLuminaStore();

  return (
    <div className="bg-blush-50 min-h-[70vh] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-6xl space-y-14">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5 flex justify-center">
            <div className="lumina-arch overflow-hidden bg-blush-200 aspect-[4/5] w-full max-w-[380px] lumina-shadow-lg lumina-border-rose">
              <img
                src="/produtos/originais/11-liphoney-franciny-ehlke.jpg"
                alt="LUMINÁ Beauty & Accessories"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-gold">
              Nossa história
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.08] text-ink">
              Sobre a <em className="italic font-medium">LUMINÁ</em>
            </h1>
            <p className="text-base leading-relaxed text-ink-soft">
              {storeSettings.aboutText}
            </p>
            <p className="text-sm text-ink-soft">
              Atendimento em <strong className="text-ink">{storeSettings.city}</strong> ·{' '}
              Instagram <strong className="text-ink">{storeSettings.instagram}</strong>
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/catalogo"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
              >
                Explorar catálogo
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/contato"
                className="inline-flex h-11 items-center rounded-full border border-rose-gold/30 bg-pearl px-6 text-xs font-bold uppercase tracking-wider text-ink hover:bg-blush-100"
              >
                Falar conosco
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Sparkles,
              title: 'Curadoria delicada',
              desc: 'Cada item de maquiagem, skincare e acessório é escolhido pensando em qualidade, acabamento e beleza no dia a dia.',
            },
            {
              icon: Heart,
              title: 'Atendimento próximo',
              desc: 'Você monta seu pedido com calma pelo site e recebe atenção humana no WhatsApp para tirar dúvidas sobre tons e entrega.',
            },
            {
              icon: ShieldCheck,
              title: 'Transparência total',
              desc: 'Sem taxas surpresas ou cobranças automáticas. Estoque, entrega e pagamento são confirmados antes de finalizar.',
            },
          ].map((val) => {
            const Icon = val.icon;
            return (
              <div key={val.title} className="lumina-card p-6 space-y-3">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-blush-100 text-rose-gold">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  {val.title}
                </h2>
                <p className="text-sm leading-relaxed text-ink-soft">
                  {val.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
