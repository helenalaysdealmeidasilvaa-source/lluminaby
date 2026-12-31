// Armazenamento em memória (server-only) para modo demo sem Supabase.
// Permite testar cadastro, login, rate limit, reset de PIN no admin e exclusão LGPD
// localmente sem depender de Twilio ou Supabase.
// NUNCA importar este arquivo em componentes 'use client'.

export const DEMO_CUSTOMER_COOKIE = 'lumina_demo_customer';

export interface DemoCustomerRecord {
  id: string;
  fullName: string;
  whatsapp: string; // Formatado (XX) XXXXX-XXXX
  normalizedWhatsapp: string; // 55XXXXXXXXXXX
  pinHash: string;
  marketingOptIn: boolean;
  createdAt: string;
}

const globalForDemoCustomers = globalThis as unknown as {
  __luminaDemoCustomers?: Map<string, DemoCustomerRecord>;
};

function getStore(): Map<string, DemoCustomerRecord> {
  if (!globalForDemoCustomers.__luminaDemoCustomers) {
    globalForDemoCustomers.__luminaDemoCustomers = new Map();
  }
  return globalForDemoCustomers.__luminaDemoCustomers;
}

export async function hashDemoPin(pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(`lumina-demo-pin-v1:${pin.trim()}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyDemoPin(pin: string, expectedHash: string): Promise<boolean> {
  const actualHash = await hashDemoPin(pin);
  if (actualHash.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHash.length; i += 1) {
    diff |= actualHash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

export function listDemoCustomers(): DemoCustomerRecord[] {
  return Array.from(getStore().values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export function findDemoCustomerById(id: string): DemoCustomerRecord | null {
  return getStore().get(id) ?? null;
}

export function findDemoCustomerByWhatsapp(
  normalizedWhatsapp: string
): DemoCustomerRecord | null {
  for (const record of getStore().values()) {
    if (record.normalizedWhatsapp === normalizedWhatsapp) {
      return record;
    }
  }
  return null;
}

export function createDemoCustomer(record: DemoCustomerRecord): DemoCustomerRecord {
  getStore().set(record.id, record);
  return record;
}

export function updateDemoCustomerPin(id: string, pinHash: string): DemoCustomerRecord | null {
  const store = getStore();
  const existing = store.get(id);
  if (!existing) return null;
  const updated: DemoCustomerRecord = { ...existing, pinHash };
  store.set(id, updated);
  return updated;
}

export function deleteDemoCustomer(id: string): boolean {
  return getStore().delete(id);
}

export function toPublicDemoCustomer(record: DemoCustomerRecord) {
  return {
    id: record.id,
    fullName: record.fullName,
    whatsapp: record.whatsapp,
    verified: true,
    marketingOptIn: record.marketingOptIn,
    createdAt: record.createdAt,
  };
}
