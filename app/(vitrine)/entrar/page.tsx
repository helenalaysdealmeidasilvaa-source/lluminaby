'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLuminaStore } from '@/context/LuminaStoreContext';
import { isValidPin } from '@/lib/customerAuth';
import {
  cn,
  digitsOnly,
  formatWhatsAppBR,
  isValidWhatsAppBR,
} from '@/lib/format';

type AuthMode = 'login' | 'register';

function formatRetryWait(seconds: number): string {
  if (seconds <= 60) return `${seconds} segundos`;
  const mins = Math.ceil(seconds / 60);
  return `${mins} minuto${mins === 1 ? '' : 's'}`;
}

function EntrarForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { customerSession, loginCustomer, hydrated, storeSettings } = useLuminaStore();

  const nextParam = searchParams.get('next') || '/minha-conta';
  const nextPath = nextParam.startsWith('/') && !nextParam.startsWith('//')
    ? nextParam
    : '/minha-conta';
  const presetName = searchParams.get('nome') || '';
  const presetWhatsapp = searchParams.get('whatsapp') || '';
  const presetMode: AuthMode =
    searchParams.get('modo') === 'cadastro' ? 'register' : 'login';

  const [mode, setMode] = useState<AuthMode>(presetMode);
  const [fullName, setFullName] = useState(presetName);
  const [whatsapp, setWhatsapp] = useState(
    presetWhatsapp ? formatWhatsAppBR(presetWhatsapp) : ''
  );
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (presetName) setFullName(presetName);
    if (presetWhatsapp) setWhatsapp(formatWhatsAppBR(presetWhatsapp));
    if (searchParams.get('modo') === 'cadastro') setMode('register');
  }, [presetName, presetWhatsapp, searchParams]);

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

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setPin('');
    setConfirmPin('');
    setShowForgotHelp(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidWhatsAppBR(whatsapp)) {
      setError('Informe um WhatsApp válido com DDD: (XX) XXXXX-XXXX.');
      return;
    }
    if (!isValidPin(pin)) {
      setError('Digite seu PIN de 6 números.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsapp, pin }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        remainingAttempts?: number;
        retryAfterSeconds?: number;
        customer?: {
          id: string;
          fullName: string;
          whatsapp: string;
          verified: boolean;
          marketingOptIn: boolean;
        };
      };

      if (res.status === 429) {
        const waitText = formatRetryWait(data.retryAfterSeconds ?? 600);
        setError(`Muitas tentativas. Aguarde cerca de ${waitText} para tentar novamente.`);
        return;
      }

      if (!res.ok || !data.ok || !data.customer) {
        const extra =
          typeof data.remainingAttempts === 'number' && data.remainingAttempts > 0
            ? ` (${data.remainingAttempts} tentativa${data.remainingAttempts === 1 ? '' : 's'} restante${data.remainingAttempts === 1 ? '' : 's'})`
            : '';
        setError(`${data.error || 'WhatsApp ou PIN inválidos.'}${extra}`);
        return;
      }

      loginCustomer(data.customer);
      router.push(nextPath);
    } catch {
      setError('Não foi possível conectar agora. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Informe seu nome completo.');
      return;
    }
    if (!isValidWhatsAppBR(whatsapp)) {
      setError('Informe um WhatsApp válido com DDD: (XX) XXXXX-XXXX.');
      return;
    }
    if (!isValidPin(pin)) {
      setError('Crie um PIN numérico com exatamente 6 dígitos.');
      return;
    }
    if (confirmPin !== pin) {
      setError('Os PINs digitados não coincidem.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          whatsapp,
          pin,
          confirmPin,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        customer?: {
          id: string;
          fullName: string;
          whatsapp: string;
          verified: boolean;
          marketingOptIn: boolean;
        };
      };

      if (!res.ok || !data.ok || !data.customer) {
        setError(data.error || 'Não foi possível criar sua conta agora.');
        return;
      }

      loginCustomer(data.customer);
      router.push(nextPath);
    } catch {
      setError('Não foi possível conectar agora. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const instagramHandle = storeSettings.instagram || '@llumina.beautyy';
  const instagramUrl = `https://www.instagram.com/${instagramHandle.replace(/^@/, '')}/`;

  return (
    <div className="lumina-card-lg mx-auto max-w-md p-6 sm:p-9 space-y-6">
      <div className="text-center space-y-2">
        <span className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-blush-100 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-rose-gold lumina-border-rose-soft">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Área da Cliente
        </span>
        <h1 className="font-serif text-4xl font-semibold text-ink">
          {mode === 'login' ? (
            <>
              Entrar na <em className="italic font-medium">LUMINÁ</em>
            </>
          ) : (
            <>
              Criar conta <em className="italic font-medium">LUMINÁ</em>
            </>
          )}
        </h1>
        <p className="text-sm text-ink-soft">
          {mode === 'login'
            ? 'Entre com seu WhatsApp e PIN de 6 dígitos para acompanhar pedidos, favoritos e avaliações.'
            : 'Cadastre seu nome, WhatsApp e crie um PIN de 6 números para acompanhar seus pedidos.'}
        </p>
      </div>

      {/* Abas Entrar / Nova cliente */}
      <div
        role="tablist"
        aria-label="Tipo de acesso"
        className="grid grid-cols-2 gap-1.5 rounded-full bg-blush-100 p-1 lumina-border-rose-soft"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => switchMode('login')}
          className={cn(
            'h-10 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer',
            mode === 'login'
              ? 'bg-pearl text-plum shadow-sm'
              : 'text-ink-soft hover:text-ink'
          )}
        >
          Já tenho conta
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => switchMode('register')}
          className={cn(
            'h-10 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer',
            mode === 'register'
              ? 'bg-pearl text-plum shadow-sm'
              : 'text-ink-soft hover:text-ink'
          )}
        >
          Nova cliente
        </button>
      </div>

      {mode === 'login' ? (
        <form onSubmit={handleLogin} className="space-y-4">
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
              autoComplete="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(formatWhatsAppBR(e.target.value))}
              placeholder="(XX) XXXXX-XXXX"
              className="h-12 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="login-pin"
                className="text-xs font-bold uppercase tracking-wider text-ink-soft"
              >
                PIN de 6 dígitos
              </label>
              <button
                type="button"
                onClick={() => setShowForgotHelp((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-plum cursor-pointer"
              >
                <HelpCircle className="h-3 w-3" aria-hidden="true" />
                Esqueci meu PIN
              </button>
            </div>
            <div className="relative">
              <input
                id="login-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="current-password"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(digitsOnly(e.target.value).slice(0, 6))}
                placeholder="••••••"
                className="h-13 w-full rounded-full bg-blush-50 pl-11 pr-12 text-center font-mono text-xl font-extrabold tracking-[0.4em] text-plum lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              />
              <Lock
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-rose-gold"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? 'Ocultar PIN' : 'Mostrar PIN'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-ink-soft hover:text-ink cursor-pointer"
              >
                {showPin ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {showForgotHelp && (
            <div className="rounded-2xl bg-blush-100/90 p-4 text-xs leading-relaxed text-ink-soft lumina-border-rose-soft space-y-2">
              <p className="font-bold text-ink">Precisa redefinir seu PIN?</p>
              <p>
                Chame a nossa equipe pelo atendimento da loja ({' '}
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-rose-500 hover:underline"
                >
                  {instagramHandle}
                </a>{' '}
                ou pela página{' '}
                <Link href="/contato" className="font-bold text-rose-500 hover:underline">
                  Contato
                </Link>
                ) e redefinimos seu PIN de 6 dígitos na hora pelo painel.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl bg-danger/10 px-3.5 py-2.5 text-xs font-bold text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="lumina-sheen-btn flex h-12 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink disabled:opacity-60 cursor-pointer"
          >
            <span className="relative z-10">
              {submitting ? 'Entrando...' : 'Entrar na minha conta'}
            </span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label
              htmlFor="register-name"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
            >
              Nome completo
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex: Juliana Martins"
              className="h-12 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          <div>
            <label
              htmlFor="register-whatsapp"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
            >
              WhatsApp
            </label>
            <input
              id="register-whatsapp"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(formatWhatsAppBR(e.target.value))}
              placeholder="(XX) XXXXX-XXXX"
              className="h-12 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="register-pin"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
              >
                Criar PIN (6 díg.)
              </label>
              <input
                id="register-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(digitsOnly(e.target.value).slice(0, 6))}
                placeholder="000000"
                className="h-12 w-full rounded-full bg-blush-50 px-3 text-center font-mono text-lg font-extrabold tracking-[0.28em] text-plum lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              />
            </div>

            <div>
              <label
                htmlFor="register-confirm-pin"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
              >
                Confirmar PIN
              </label>
              <input
                id="register-confirm-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={6}
                value={confirmPin}
                onChange={(e) =>
                  setConfirmPin(digitsOnly(e.target.value).slice(0, 6))
                }
                placeholder="000000"
                className="h-12 w-full rounded-full bg-blush-50 px-3 text-center font-mono text-lg font-extrabold tracking-[0.28em] text-plum lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-soft cursor-pointer">
            <input
              type="checkbox"
              checked={showPin}
              onChange={(e) => setShowPin(e.target.checked)}
              className="h-3.5 w-3.5 accent-plum"
            />
            Mostrar dígitos do PIN
          </label>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl bg-danger/10 px-3.5 py-2.5 text-xs font-bold text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="lumina-sheen-btn flex h-12 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl hover:bg-ink disabled:opacity-60 cursor-pointer"
          >
            <span className="relative z-10">
              {submitting ? 'Criando conta...' : 'Criar conta e entrar'}
            </span>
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
