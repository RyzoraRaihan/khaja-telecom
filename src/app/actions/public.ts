"use server";

import { contactSchema, firstError, newsletterSchema, reviewSchema, trackOrderSchema } from "@/lib/validators";
import { createAdminClient, createPublicClient, createSessionClient, hasServiceRole, isSupabaseConfigured } from "@/lib/supabase/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { PAYMENT_LABEL, PAYMENT_STATUS_LABEL, ORDER_STATUS_LABEL } from "@/lib/constants";
import type { ActionState } from "@/components/action-form";

function fail(message: string): ActionState {
  return { ok: false, message };
}

export async function subscribeNewsletter(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limit = rateLimit(await clientKey("newsletter"), 5, 60_000);
  if (!limit.ok) return fail("Too many requests. Please try again shortly.");
  const parsed = newsletterSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return fail(firstError(parsed.error));
  if (!isSupabaseConfigured()) return fail("The store is not connected to its database yet.");
  try {
    const sb = createPublicClient();
    const { error } = await sb.from("ryzora_newsletter").insert({ email: parsed.data.email.toLowerCase() });
    if (error) {
      if (error.code === "23505") return { ok: true, message: "You are already subscribed. Thank you!" };
      return fail("Could not subscribe right now. Please try again later.");
    }
    return { ok: true, message: "Subscribed. Look out for RYZORA offers in your inbox." };
  } catch {
    return fail("Could not subscribe right now. Please try again later.");
  }
}

export async function sendContactMessage(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limit = rateLimit(await clientKey("contact"), 5, 60_000);
  if (!limit.ok) return fail("Too many requests. Please try again shortly.");
  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    subject: formData.get("subject"),
    message: formData.get("message"),
  });
  if (!parsed.success) return fail(firstError(parsed.error));
  if (!isSupabaseConfigured()) return fail("The store is not connected to its database yet.");
  try {
    const sb = createPublicClient();
    const { error } = await sb.from("ryzora_contact_messages").insert(parsed.data);
    if (error) return fail("Could not send your message right now. Please call or WhatsApp us instead.");
    return { ok: true, message: "Message received. Our team will contact you soon." };
  } catch {
    return fail("Could not send your message right now. Please call or WhatsApp us instead.");
  }
}

export async function submitReview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limit = rateLimit(await clientKey("review"), 5, 10 * 60_000);
  if (!limit.ok) return fail("Too many review attempts. Please try again later.");
  const user = await getSessionUser();
  if (!user) return fail("Please sign in to write a review.");
  const parsed = reviewSchema.safeParse({
    product_id: formData.get("product_id"),
    rating: formData.get("rating"),
    title: formData.get("title") ?? "",
    body: formData.get("body"),
  });
  if (!parsed.success) return fail(firstError(parsed.error));
  try {
    const sb = await createSessionClient();
    const name =
      (user.user_metadata?.full_name as string | undefined)?.trim() ||
      user.email?.split("@")[0] ||
      "RYZORA customer";
    const { error } = await sb.from("ryzora_reviews").insert({
      product_id: parsed.data.product_id,
      user_id: user.id,
      reviewer_name: name,
      rating: parsed.data.rating,
      title: parsed.data.title || null,
      body: parsed.data.body,
      status: "pending",
    });
    if (error) return fail("Could not save your review. Please try again.");
    return { ok: true, message: "Thank you. Your review will appear after moderation." };
  } catch {
    return fail("Could not save your review. Please try again.");
  }
}

/* ───────────── Order tracking ───────────── */

export type TrackState = {
  ok: boolean;
  message: string;
  order?: {
    order_no: string;
    status: string;
    status_label: string;
    payment_method: string;
    payment_status: string;
    payment_status_label: string;
    total: number | string;
    delivery_charge: number | string;
    discount: number | string;
    subtotal: number | string;
    created_at: string;
    courier: string | null;
    tracking_code: string | null;
    district: string;
    customer_masked: string;
    items: { name: string; qty: number; total: number | string; variant_label: string | null }[];
    history: { status: string; label: string; note: string | null; created_at: string }[];
  };
};

type TrackRow = {
  order_no: string;
  status: string;
  payment_method: string;
  payment_status: string;
  total: number;
  delivery_charge: number;
  discount: number;
  subtotal: number;
  created_at: string;
  courier: string | null;
  tracking_code: string | null;
  district: string;
  customer_name: string;
};

export async function trackOrder(_prev: TrackState | null, formData: FormData): Promise<TrackState> {
  const limit = rateLimit(await clientKey("track"), 8, 5 * 60_000);
  if (!limit.ok) return { ok: false, message: "Too many attempts. Please try again in a few minutes." };
  const parsed = trackOrderSchema.safeParse({ order_no: formData.get("order_no"), phone: formData.get("phone") });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  if (!hasServiceRole()) return { ok: false, message: "Order tracking is not configured yet." };

  const orderNo = parsed.data.order_no.toUpperCase().replace(/\s+/g, "");
  const phone = normalizePhone(parsed.data.phone);

  try {
    const db = createAdminClient();
    // Require BOTH the order number and the matching phone number.
    const { data } = await db
      .from("ryzora_orders")
      .select("id,order_no,status,payment_method,payment_status,total,delivery_charge,discount,subtotal,created_at,courier,tracking_code,district,customer_name,customer_phone")
      .eq("order_no", orderNo)
      .limit(1);
    const row = (data?.[0] as (TrackRow & { id: string; customer_phone: string }) | undefined) ?? null;
    if (!row || normalizePhone(row.customer_phone) !== phone) {
      return { ok: false, message: "No order matches this order number and phone number." };
    }
    const [itemsRes, historyRes] = await Promise.all([
      db.from("ryzora_order_items").select("name,qty,total,variant_label").eq("order_id", row.id),
      db.from("ryzora_order_status_history").select("status,note,created_at").eq("order_id", row.id).order("created_at"),
    ]);

    return {
      ok: true,
      message: "Order found.",
      order: {
        order_no: row.order_no,
        status: row.status,
        status_label: ORDER_STATUS_LABEL[row.status] ?? row.status,
        payment_method: PAYMENT_LABEL[row.payment_method] ?? row.payment_method,
        payment_status: row.payment_status,
        payment_status_label: PAYMENT_STATUS_LABEL[row.payment_status] ?? row.payment_status,
        total: row.total,
        delivery_charge: row.delivery_charge,
        discount: row.discount,
        subtotal: row.subtotal,
        created_at: row.created_at,
        courier: row.courier,
        tracking_code: row.tracking_code,
        district: row.district,
        customer_masked: row.customer_name.split(" ")[0] + " ••••",
        items: (itemsRes.data ?? []).map((i: Record<string, unknown>) => ({
          name: String(i.name ?? ""),
          qty: Number(i.qty ?? 0),
          total: Number(i.total ?? 0),
          variant_label: (i.variant_label as string | null) ?? null,
        })),
        history: (historyRes.data ?? []).map((h: Record<string, unknown>) => ({
          status: String(h.status ?? ""),
          label: ORDER_STATUS_LABEL[String(h.status)] ?? String(h.status),
          note: (h.note as string | null) ?? null,
          created_at: String(h.created_at ?? ""),
        })),
      },
    };
  } catch (error) {
    console.error("trackOrder failed", error);
    return { ok: false, message: "Could not check this order right now. Please try again later." };
  }
}

