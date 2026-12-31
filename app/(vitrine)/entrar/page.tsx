'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, KeyRound, ShieldCheck, Sparkles } from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import {
  digitsOnly,
  formatWhatsAppBR,
  isValidWhatsAppBR,
} from '@/lib/format';

function EntrarForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { customerSession, loginCustomer, hydrated } = useLuminaStore();

  const nextPath = searchParams.get('next') || '/minha-conta';
  const presetName = searchParams.get('nome') || '';
  const presetWhatsapp = searchParams.get('whatsapp') || '';

  const [step, setStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState(presetName);
  const [whatsapp, setWhatsapp] = useState(
    presetWhatsapp ? formatWhatsAppBR(presetWhatsapp) : ''
  );
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (presetName) setFullName(presetName);
    if (presetWhatsapp) setWhatsapp(formatWhatsAppBR(presetWhatsapp));
  }, [presetName, presetWhatsapp]);

  if (hydrated && customerSession) {
    return (
      <div className="lumina-card-lg mx-auto max-w-md p-8 text-center space-y-4">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-success/12 text-success">
          <ShieldCheck className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="font-serif text-3xl font-semibold text-ink">
          Você já está conectada
        </h1>
        <p className="text-sm text-ink-soft">
          Logada como <strong className="text-ink">{customerSession.fullName}</strong>{' '}
          ({customerSession.whatsapp}).
        </p>
        <Link
          href={nextPath}
          className="inline-flex h-11 w-full items-center justify-center rounded-full bg-plum text-xs font-extrabold uppercase tracking-wider text-pearl hover:bg-ink"
        >
          Ir para minha conta
        </Link>
      </div>
    );
  }

  const handleRequestCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setError('Informe seu nome completo.');
      return;
    }
    if (!isValidWhatsAppBR(whatsapp)) {
      setError('Informe um WhatsApp válido com DDD: (XX) XXXXX-XXXX.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (digitsOnly(code) !== '123456') {
      setError(
        'Código incorreto. No modo protótipo, use o código demonstrativo 123456.'
      );
      return;
    }
    setError(null);
    const id = `cli-${digitsOnly(whatsapp)}`;
    loginCustomer({
      id,
      fullName: fullName.trim(),
      whatsapp: formatWhatsAppBR(whatsapp),
      verified: true,
      marketingOptIn: false,
    });
    router.push(nextPath);
  };

  return (
    <div className="lumina-card-lg mx-auto max-w-md p-6 sm:p-9 space-y-6">
      <div className="text-center space-y-2">
        <span className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-blush-100 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-gold lumina-border-rose-soft">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Acesso sem senha
        </span>
        <h1 className="font-serif text-4xl font-semibold text-ink">
          Entrar na <em className="italic font-medium">LUMINÁ</em>
        </h1>
        <p className="text-sm text-ink-soft">
          {step === 1
            ? 'Use apenas seu nome e WhatsApp para acompanhar pedidos, favoritos e avaliações.'
            : `Digite o código de 6 dígitos enviado para ${whatsapp}.`}
        </p>
      </div>

      {step === 1 ? (
        <form onSubmit={handleRequestCode} className="space-y-4">
          <div>
            <label
              htmlFor="login-name"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
            >
              Nome completo
            </label>
            <input
              id="login-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex: Juliana Martins"
              className="h-12 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          <div>
            <label
              htmlFor="login-whatsapp"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
            >
              WhatsApp
            </label>
            <input
              id="login-whatsapp"
              type="tel"
              inputMode="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(formatWhatsAppBR(e.target.value))}
              placeholder="(XX) XXXXX-XXXX"
              className="h-12 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          {error && (
            <p className="text-xs font-bold text-danger px-1">{error}</p>
          )}

          <button
            type="submit"
            className="lumina-sheen-btn flex h-12 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink cursor-pointer"
          >
            <span className="relative z-10">Receber código</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyCode} className="space-y-4">
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-blush-100/80 px-4 py-3 text-xs text-ink lumina-border-rose-soft">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <KeyRound className="h-4 w-4 text-rose-gold" aria-hidden="true" />
              Código demonstrativo: <strong className="font-extrabold">123456</strong>
            </span>
            <button
              type="button"
              onClick={() => setCode('123456')}
              className="font-bold text-rose-500 hover:underline cursor-pointer shrink-0"
            >
              Preencher
            </button>
          </div>

          <div>
            <label
              htmlFor="login-code"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
            >
              Código de 6 dígitos
            </label>
            <input
              id="login-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(digitsOnly(e.target.value).slice(0, 6))}
              placeholder="000000"
              className="h-14 w-full rounded-full bg-blush-50 px-4 text-center font-mono text-2xl font-extrabold tracking-[0.4em] text-plum lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          {error && (
            <p className="text-xs font-bold text-danger px-1">{error}</p>
          )}

          <button
            type="submit"
            className="lumina-sheen-btn flex h-12 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink cursor-pointer"
          >
            <span className="relative z-10">Confirmar e entrar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStep(1);
              setCode('');
              setError(null);
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-bold text-ink-soft hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Alterar nome ou WhatsApp
          </button>
        </form>
      )}
    </div>
  );
}

export default function EntrarPage() {
  return (
    <div className="bg-blush-50 min-h-[75vh] px-4 py-12 sm:py-20">
      <Suspense
        fallback={
          <div className="mx-auto max-w-md text-center text-sm text-ink-soft">
            Carregando...
          </div>
        }
      >
        <EntrarForm />
      </Suspense>
    </div>
  );
}
