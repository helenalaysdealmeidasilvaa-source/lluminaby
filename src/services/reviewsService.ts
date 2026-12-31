'use client';

import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { Review, ReviewStatus } from '@/types/lumina';
import { DbReviewRow, mapDbReviewToReview } from './mappers';

export async function fetchApprovedReviews(): Promise<Review[] | null> {
  const client = createBrowserSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from('reviews')
    .select('*')
    .eq('status', 'aprovada')
    .order('created_at', { ascending: false });

  if (error || !data) return null;
  return (data as DbReviewRow[]).map(mapDbReviewToReview);
}

export async function submitReviewRemote(input: {
  productId: string | null;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
  isVerifiedPurchase: boolean;
}): Promise<Review | null> {
  const client = createBrowserSupabaseClient();
  if (!client) return null;

  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return null;

  const { data, error } = await client
    .from('reviews')
    .insert({
      product_id: input.productId,
      user_id: user.id,
      author_name: input.authorName,
      rating: input.rating,
      title: input.title ?? null,
      comment: input.comment,
      is_verified_purchase: input.isVerifiedPurchase,
      is_demo: false,
      status: 'pendente',
    })
    .select('*')
    .single();

  if (error || !data) return null;
  return mapDbReviewToReview(data as DbReviewRow);
}

export async function fetchAdminReviews(): Promise<Review[] | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await fetch('/api/admin/reviews', { cache: 'no-store' });
  if (!res.ok) return null;
  const json = (await res.json()) as { mode?: string; reviews?: Review[] };
  if (json.mode !== 'supabase' || !Array.isArray(json.reviews)) return null;
  return json.reviews;
}

export async function updateAdminReviewStatusRemote(
  reviewId: string,
  status: ReviewStatus
): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const res = await fetch('/api/admin/reviews', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewId, status }),
  });
  return res.ok;
}

export async function replyAdminReviewRemote(
  reviewId: string,
  storeReply: string
): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const res = await fetch('/api/admin/reviews', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewId, storeReply }),
  });
  return res.ok;
}

export async function deleteAdminReviewRemote(reviewId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  const res = await fetch(
    `/api/admin/reviews?id=${encodeURIComponent(reviewId)}`,
    { method: 'DELETE' }
  );
  return res.ok;
}
