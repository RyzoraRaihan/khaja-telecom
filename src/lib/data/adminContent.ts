import "server-only";
import { createAdminClient, hasServiceRole, isSupabaseConfigured } from "../supabase/server";
import type { Banner } from "../types";

type Row = Record<string, unknown>;

export function dbReady(): boolean {
  return isSupabaseConfigured() && hasServiceRole();
}

export async function getBanners(): Promise<Banner[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data, error } = await db.from("ryzora_banners").select("*").order("placement").order("sort_order");
    if (error) return [];
    return (data ?? []).map((r: Row) => ({
      id: String(r.id),
      placement: (r.placement as Banner["placement"]) ?? "hero",
      title: (r.title as string | null) ?? null,
      subtitle: (r.subtitle as string | null) ?? null,
      eyebrow: (r.eyebrow as string | null) ?? null,
      image_url: (r.image_url as string | null) ?? null,
      link_url: (r.link_url as string | null) ?? null,
      cta_label: (r.cta_label as string | null) ?? null,
      sort_order: Number(r.sort_order ?? 0),
      active: r.active === undefined ? true : Boolean(r.active),
      starts_at: (r.starts_at as string | null) ?? null,
      ends_at: (r.ends_at as string | null) ?? null,
    }));
  } catch {
    return [];
  }
}

export type AdminReview = {
  id: string;
  product_id: string;
  product_name: string;
  reviewer_name: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: string;
  created_at: string;
};

export async function getReviewsAdmin(): Promise<AdminReview[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data, error } = await db.from("ryzora_reviews").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) return [];
    const list = (data ?? []) as Row[];
    const ids = [...new Set(list.map((r) => String(r.product_id)))];
    const names = new Map<string, string>();
    if (ids.length) {
      const { data: products } = await db.from("ryzora_products").select("id,name").in("id", ids);
      for (const p of (products ?? []) as Row[]) names.set(String(p.id), String(p.name ?? "Product"));
    }
    return list.map((r) => ({
      id: String(r.id),
      product_id: String(r.product_id),
      product_name: names.get(String(r.product_id)) ?? "(deleted product)",
      reviewer_name: String(r.reviewer_name ?? "Customer"),
      rating: Number(r.rating ?? 0),
      title: (r.title as string | null) ?? null,
      body: (r.body as string | null) ?? null,
      status: String(r.status ?? "pending"),
      created_at: String(r.created_at ?? ""),
    }));
  } catch {
    return [];
  }
}

export { getContactMessages, getAllPosts, getPagesAdmin, getActivityLogs } from "./admin";
