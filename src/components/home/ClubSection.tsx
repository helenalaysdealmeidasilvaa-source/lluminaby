'use client';

import React, { useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { formatWhatsAppBR, isValidWhatsAppBR } from '@/lib/format';

const CLUB_STORAGE_KEY = 'lumina_club_members';

export function ClubSection() {
  const { customerSession, updateCustomerSession, showToast } = useLuminaStore();

  const [name, setName] = useState(customerSession?.fullName ?? '');
  const [whatsapp, setWhatsapp] = useState(customerSession?.whatsapp ?? '');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Informe seu nome para entrar no Clube LUMINÁ.');
      return;
    }
    if (!isValidWhatsAppBR(whatsapp)) {
      setError('Informe um WhatsApp válido com DDD (ex: (11) 99999-9999).');
      return;
    }
    if (!consent) {
      setError('Marque a autorização para receber novidades no WhatsApp.');
      return;
    }

    setError(null);
    try {
      const raw = window.localStorage.getItem(CLUB_STORAGE_KEY);
      const list = raw ? (JSON.parse(raw) as Array<Record<string, unknown>>) : [];
      list.push({
        name: trimmedName,
        whatsapp,
        consent: true,
        joinedAt: new Date().toISOString(),
      });
      window.localStorage.setItem(CLUB_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore storage quota errors
    }

    if (customerSession) {
      updateCustomerSession({ marketingOptIn: true });
    }

    setJoined(true);
    showToast('Bem-vinda ao Clube LUMINÁ! Cadastro salvo com sucesso.', 'success');
  };

  return (
    <section
      aria-labelledby="clube-heading"
      className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8"
    >
      <div className="lumina-card-lg lumina-grain overflow-hidden bg-gradient-to-br from-blush-100 via-pearl to-blush-200/70 px-6 py-10 sm:px-10 sm:py-12">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-12 lg:items-center">
          <div className="min-w-0 lg:col-span-6 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pearl/90 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-gold lumina-border-rose-soft">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Convite opcional
            </span>
            <h2
              id="clube-heading"
              className="font-serif text-3xl sm:text-4xl font-semibold text-ink"
            >
              Clube <em className="italic font-medium">LUMINÁ</em>
            </h2>
            <p className="text-sm leading-relaxed text-ink-soft max-w-md">
              Quer ficar sabendo primeiro quando chegarem novidades, reposições e
              ofertas especiais? Deixe seu contato para receber avisos ocasionais
              no WhatsApp — sem spam e com liberdade para sair quando quiser.
            </p>
          </div>

          <div className="min-w-0 lg:col-span-6">
            {joined ? (
              <div className="rounded-[24px] bg-pearl p-6 text-center lumina-border-rose-soft">
                <CheckCircle2
                  className="mx-auto h-10 w-10 text-success"
                  aria-hidden="true"
                />
                <h3 className="mt-3 font-serif text-2xl font-semibold text-ink">
                  Você está no Clube LUMINÁ
                </h3>
                <p className="mt-1.5 text-sm text-ink-soft">
                  Obrigada, {name.split(' ')[0]}! Registramos seu consentimento
                  demonstrativo para novidades em {whatsapp}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setJoined(false);
                    setConsent(false);
                  }}
                  className="mt-4 text-xs font-bold uppercase tracking-wider text-rose-500 hover:underline cursor-pointer"
                >
                  Atualizar dados
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="rounded-[24px] bg-pearl/90 p-5 sm:p-6 space-y-3.5 lumina-border-rose-soft"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="club-name"
                      className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft"
                    >
                      Seu nome
                    </label>
                    <input
                      id="club-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Ana Paula"
                      className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink placeholder:text-ink-soft/60 lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="club-whatsapp"
                      className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink-soft"
                    >
                      WhatsApp
                    </label>
                    <input
                      id="club-whatsapp"
                      type="tel"
                      inputMode="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(formatWhatsAppBR(e.target.value))}
                      placeholder="(11) 99999-9999"
                      className="h-11 w-full rounded-full bg-blush-50 px-4 text-sm text-ink placeholder:text-ink-soft/60 lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-soft cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-rose-gold/40 accent-plum shrink-0"
                  />
                  <span>
                    Autorizo a LUMINÁ a enviar novidades, lançamentos e promoções
                    pelo meu WhatsApp. Este consentimento é separado dos avisos de
                    pedido.
                  </span>
                </label>

                {error && (
                  <p className="text-xs font-semibold text-danger">{error}</p>
                )}

                <button
                  type="submit"
                  className="lumina-sheen-btn flex h-11 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl transition-colors hover:bg-ink cursor-pointer"
                >
                  <span className="relative z-10">Quero participar</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
