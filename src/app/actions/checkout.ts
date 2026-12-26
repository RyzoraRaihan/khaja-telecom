"use server";

import { checkoutSchema, firstError } from "@/lib/validators";
import { createAdminClient, hasServiceRole, isSupabaseConfigured } from "@/lib/supabase/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/auth";
import { orderToken } from "@/lib/tokens";
import { orderEmailHtml, sendEmail } from "@/lib/email";
import { initSslcommerz, sslcommerzEnabled } from "@/lib/sslcommerz";
import type { ActionState } from "@/components/action-form";

const ERROR_TEXT: Record<string, string> = {
  INVALID_NAME: "Enter your full name.",
  INVALID_PHONE: "Enter a valid Bangladeshi mobile number.",
  INVALID_ADDRESS: "Enter your complete delivery address.",
  INVALID_PAYMENT_METHOD: "Choose a valid payment method.",
  EMPTY_CART: "Your cart is empty.",
  TOO_MANY_ITEMS: "Too many items in one order. Please split the order.",
  INVALID_QTY: "One item has an invalid quantity.",
  PRODUCT_NOT_FOUND: "An item in your cart is no longer available.",
  PRODUCT_UNAVAILABLE: "is not available right now",
  INVALID_PRICE: "has an invalid price. Please contact support.",
  VARIANT_NOT_FOUND: "An option you selected is no longer available",
  OUT_OF_STOCK: "does not have enough stock for the quantity you selected",
  INVALID_COUPON: "This coupon code is not valid.",
  COUPON_NOT_STARTED: "This coupon is not active yet.",
  COUPON_EXPIRED: "This coupon has expired.",
  COUPON_LIMIT_REACHED: "This coupon has reached its usage limit.",
  COUPON_MIN_ORDER: "Your order does not reach the minimum amount for this coupon.",
};

function friendlyRpcError(message: string): string {
  const [code, detail] = message.split(/:(.*)/s);
  const base = ERROR_TEXT[code?.trim() ?? ""] ?? "Could not place the order. Please try again.";
  if (detail && ["OUT_OF_STOCK", "PRODUCT_UNAVAILABLE", "VARIANT_NOT_FOUND", "INVALID_PRICE"].includes(code?.trim())) {
    return `${detail.trim()} ${base}.`.trim();
  }
  if (code?.trim() === "COUPON_MIN_ORDER") return `Minimum order for this coupon is ৳${detail ?? ""}.`;
  return base;
}

export async function placeOrder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limit = rateLimit(await clientKey("checkout"), 10, 60_000);
  if (!limit.ok) return { ok: false, message: "Too many attempts. Please wait a moment and try again." };
  if (!isSupabaseConfigured() || !hasServiceRole()) {
    return { ok: false, message: "Checkout is not configured yet. Set the Supabase environment variables first." };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? "{}"));
  } catch {
    return { ok: false, message: "Could not read your cart. Please reload the page." };
  }

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const data = parsed.data;

  if (data.payment_method === "sslcommerz" && !sslcommerzEnabled()) {
    return { ok: false, message: "Online card payment is not available right now. Please choose Cash on Delivery or a mobile wallet." };
  }
  if (["bkash", "nagad", "rocket", "upay"].includes(data.payment_method)) {
    if (!data.payment_ref || data.payment_ref.length < 4) {
      return { ok: false, message: "Enter the transaction ID (TrxID) from your payment app." };
    }
  }

  try {
    const db = createAdminClient();
    const user = await getSessionUser();

    // Payment method must be enabled in the admin settings.
    const { data: methodRows } = await db
      .from("ryzora_payment_methods")
      .select("code,enabled")
      .eq("code", data.payment_method)
      .eq("enabled", true)
      .limit(1);
    if (!methodRows || methodRows.length === 0) {
      return { ok: false, message: "This payment method is not available right now." };
    }

    const { data: order, error } = await db.rpc("ryzora_place_order", {
      p_customer: {
        full_name: data.customer.full_name,
        phone: data.customer.phone,
        email: data.customer.email,
        division: data.customer.division,
        district: data.customer.district,
        upazila: data.customer.upazila,
        address: data.customer.address,
        note: data.customer.note,
      },
      p_items: data.items,
      p_payment_method: data.payment_method,
      p_coupon_code: data.coupon_code || null,
      p_user_id: user?.id ?? null,
      p_payment_ref: data.payment_ref || null,
      p_payment_sender: data.payment_sender || null,
    });

    if (error) {
      console.error("place_order failed", error.message);
      return { ok: false, message: friendlyRpcError(error.message) };
    }

    const placed = order as { order_id: string; order_no: string; total: number };

    // Optional notification email (skipped silently when no provider key is set).
    if (data.customer.email) {
      void sendEmail({
        to: data.customer.email,
        subject: `Order ${placed.order_no} received - RYZORA`,
        html: orderEmailHtml({
          order_no: placed.order_no,
          customer_name: data.customer.full_name,
          total: Number(placed.total),
          status: "Pending",
          payment_method: data.payment_method,
        }),
      });
    }

    // Hosted card payment: create a gateway session for the placed order.
    if (data.payment_method === "sslcommerz") {
      const { data: items } = await db
        .from("ryzora_order_items")
        .select("name,qty,price")
        .eq("order_id", placed.order_id);
      const init = await initSslcommerz({
        order_no: placed.order_no,
        total: Number(placed.total),
        customer_name: data.customer.full_name,
        customer_phone: data.customer.phone,
        customer_email: data.customer.email || null,
        address: data.customer.address,
        district: data.customer.district,
        items: (items ?? []).map((i: Record<string, unknown>) => ({
          name: String(i.name),
          qty: Number(i.qty),
          price: Number(i.price),
        })),
      });
      if ("url" in init) {
        return { ok: true, message: "Redirecting to payment…", redirect: init.url };
      }
      return { ok: false, message: `Order ${placed.order_no} was saved, but payment could not start: ${init.error}` };
    }

    const token = orderToken(placed.order_no);
    return {
      ok: true,
      message: "Order placed.",
      redirect: `/order/${encodeURIComponent(placed.order_no)}?token=${token}`,
    };
  } catch (error) {
    console.error("placeOrder failed", error);
    return { ok: false, message: "Could not place the order right now. Please try again." };
  }
}
