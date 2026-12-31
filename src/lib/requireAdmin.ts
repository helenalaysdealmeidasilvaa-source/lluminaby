import { cookies } from 'next/headers';
import {
  ADMIN_SESSION_COOKIE,
  AdminSessionPayload,
  verifyAdminSession,
} from '@/lib/adminSession';

export async function requireAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSession(token);
}
