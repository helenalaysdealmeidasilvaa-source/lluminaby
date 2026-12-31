// Utilitários puros para autenticação de cliente por WhatsApp + PIN de 6 dígitos.
// Seguro para importar em componentes Client e Server (sem segredos).

import { digitsOnly } from '@/lib/format';

/**
 * Normaliza um WhatsApp brasileiro para dígitos com DDI 55 (ex: 5581999999999).
 */
export function normalizeWhatsappWithDdi(raw: string): string {
  const digits = digitsOnly(raw);
  if (!digits) return '';
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
    return digits;
  }
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

/**
 * Extrai os 10 ou 11 dígitos locais (sem DDI 55) para casar pedidos de formatos variados.
 */
export function normalizeLocalWhatsapp(raw: string): string {
  const digits = digitsOnly(raw);
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
    return digits.slice(2);
  }
  return digits;
}

export function isValidNormalizedWhatsapp(digits: string): boolean {
  return /^55\d{10,11}$/.test(digits);
}

/**
 * Gera o identificador interno invisível usado no Supabase Auth.
 */
export function toInternalCustomerEmail(normalizedWhatsapp: string): string {
  return `${normalizedWhatsapp}@cliente.lumina.app`;
}

export function isValidPin(pin: string): boolean {
  return /^\d{6}$/.test(pin.trim());
}

/**
 * Gera um PIN numérico aleatório de 6 dígitos usando crypto.getRandomValues.
 */
export function generateRandomPin(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(arr[0] % 1_000_000).padStart(6, '0');
}
