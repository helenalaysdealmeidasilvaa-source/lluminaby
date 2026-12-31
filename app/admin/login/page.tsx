'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, ShieldAlert } from 'lucide-react';

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryAfterSeconds, setRetryAfterSeconds] = useState(0);

  useEffect(() => {
    if (retryAfterSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRetryAfterSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAfterSeconds > 0]);

  const isLocked = retryAfterSeconds > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || isLocked) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        retryAfterSeconds?: number;
      };

      if (res.status === 429) {
        const wait = Math.max(1, Number(data.retryAfterSeconds ?? 600));
        setRetryAfterSeconds(wait);
        setError(null);
        return;
      }

      if (!res.ok || !data.ok) {
        setError(data.error || 'E-mail ou senha inválidos.');
        return;
      }

      router.replace('/admin');
      router.refresh();
    } catch {
      setError('Falha de conexão ao autenticar. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-blush-50 px-4 py-12">
      <div className="lumina-card-lg w-full max-w-md p-7 sm:p-10 space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <img
            src="/logo-lumina.png"
            alt="LUMINÁ Beauty & Accessories"
            className="h-16 w-16 rounded-full object-cover border border-rose-gold/25 bg-blush-200"
          />
          <div>
            <p className="font-serif text-3xl font-semibold tracking-[0.14em] text-ink leading-none">
              LUMINÁ
            </p>
            <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.22em] text-rose-gold">
              Painel da Lojista
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blush-100 px-3.5 py-1 text-[11px] font-bold text-plum lumina-border-rose-soft">
            <Lock className="h-3.5 w-3.5 text-rose-gold" aria-hidden="true" />
            Acesso Restrito
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
            >
              E-mail
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              disabled={isLocked || submitting}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@gmail.com"
              className="h-12 w-full rounded-full bg-blush-50 px-4 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30 disabled:opacity-55"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-soft"
            >
              Senha
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                disabled={isLocked || submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-12 w-full rounded-full bg-blush-50 pl-4 pr-12 text-sm text-ink lumina-border-rose focus:bg-pearl focus:outline-none focus:ring-2 focus:ring-rose-500/30 disabled:opacity-55"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-blush-100 hover:text-ink cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {isLocked && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3 text-xs font-bold text-danger"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Muitas tentativas. Aguarde{' '}
                <strong className="font-mono">
                  {formatCountdown(retryAfterSeconds)}
                </strong>{' '}
                para tentar novamente.
              </span>
            </div>
          )}

          {!isLocked && error && (
            <p
              role="alert"
              className="rounded-xl bg-danger/10 px-4 py-2.5 text-xs font-bold text-danger"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLocked || submitting}
            className="lumina-sheen-btn flex h-12 w-full items-center justify-center rounded-full bg-plum px-6 text-xs font-extrabold uppercase tracking-[0.14em] text-pearl transition-colors hover:bg-ink disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="relative z-10">
              {submitting
                ? 'Verificando...'
                : isLocked
                  ? `Bloqueado (${formatCountdown(retryAfterSeconds)})`
                  : 'Entrar'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
