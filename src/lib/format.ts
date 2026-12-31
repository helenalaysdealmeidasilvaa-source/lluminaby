import { OrderStatus, PaymentPreference } from '@/types/lumina';

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatWhatsAppBR(value: string): string {
  const digits = digitsOnly(value).slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export function isValidWhatsAppBR(value: string): boolean {
  const len = digitsOnly(value).length;
  return len === 10 || len === 11;
}

export function formatDateBR(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatPublicAuthorName(fullName: string): string {
  const cleaned = fullName.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Cliente LUMINÁ';
  if (
    cleaned.toLowerCase() === 'cliente luminá' ||
    cleaned.toLowerCase() === 'cliente lumina'
  ) {
    return 'Cliente LUMINÁ';
  }
  const parts = cleaned.split(' ');
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  const initial = last.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '').charAt(0).toUpperCase();
  return initial ? `${parts[0]} ${initial}.` : parts[0];
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear().toString().slice(-2);
  return `LUM-${year}${num}`;
}

export function slugify(text: string): string {
  return normalizeText(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface OrderStatusMeta {
  label: string;
  customerLabel: string;
  badgeClass: string;
  stepIndex: number;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  novo: {
    label: 'Novo',
    customerLabel: 'Aguardando contato da loja',
    badgeClass: 'bg-blush-200/80 text-plum border-rose-gold/25',
    stepIndex: 0,
  },
  aguardando_contato: {
    label: 'Aguardando contato',
    customerLabel: 'Aguardando contato da loja',
    badgeClass: 'bg-warning/12 text-warning border-warning/25',
    stepIndex: 0,
  },
  confirmado: {
    label: 'Confirmado',
    customerLabel: 'Pedido confirmado',
    badgeClass: 'bg-rose-500/12 text-rose-500 border-rose-500/25',
    stepIndex: 1,
  },
  separando: {
    label: 'Separando',
    customerLabel: 'Separando seus itens',
    badgeClass: 'bg-blush-200 text-ink border-rose-gold/30',
    stepIndex: 2,
  },
  pronto_retirada: {
    label: 'Pronto para retirada',
    customerLabel: 'Pronto para retirada',
    badgeClass: 'bg-success/12 text-success border-success/25',
    stepIndex: 3,
  },
  saiu_entrega: {
    label: 'Saiu para entrega',
    customerLabel: 'Saiu para entrega',
    badgeClass: 'bg-success/12 text-success border-success/25',
    stepIndex: 3,
  },
  entregue: {
    label: 'Entregue',
    customerLabel: 'Entregue',
    badgeClass: 'bg-success/15 text-success border-success/30',
    stepIndex: 4,
  },
  cancelado: {
    label: 'Cancelado',
    customerLabel: 'Cancelado',
    badgeClass: 'bg-danger/10 text-danger border-danger/25',
    stepIndex: -1,
  },
};

export const PAYMENT_PREFERENCE_LABELS: Record<PaymentPreference, string> = {
  pix: 'Pix',
  cartao: 'Cartão',
  dinheiro: 'Dinheiro',
  combinar: 'Combinar no WhatsApp',
};
