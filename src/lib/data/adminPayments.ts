import "server-only";
import { createAdminClient, hasServiceRole, isSupabaseConfigured } from "../supabase/server";
import type { PaymentMethod } from "../types";

type Row = Record<string, unknown>;

export function dbReady(): boolean {
  return isSupabaseConfigured() && hasServiceRole();
}

export async function getPaymentMethodsAdmin(): Promise<PaymentMethod[]> {
  if (!dbReady()) return [];
  try {
    const db = createAdminClient();
    const { data, error } = await db.from("ryzora_payment_methods").select("*").order("sort_order");
    if (error) return [];
    return (data ?? []).map((r: Row) => ({
      id: String(r.id),
      code: String(r.code),
      name: String(r.name),
      account_number: (r.account_number as string | null) ?? null,
      account_type: (r.account_type as string | null) ?? null,
      instructions: (r.instructions as string | null) ?? null,
      enabled: Boolean(r.enabled),
      sort_order: Number(r.sort_order ?? 0),
    }));
  } catch {
    return [];
  }
}

export { getPayments, getRefunds } from "./admin";
