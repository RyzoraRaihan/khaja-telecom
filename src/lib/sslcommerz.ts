import "server-only";
import { SITE_URL } from "./constants";

export type SslOrder = {
  order_no: string;
  total: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  address: string;
  district: string;
  items: { name: string; qty: number; price: number }[];
};

export function sslcommerzEnabled(): boolean {
  return Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWORD);
}

function baseUrl(): string {
  return process.env.SSLCOMMERZ_MODE === "live"
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";
}

/** Creates an SSLCommerz session and returns the hosted checkout URL. */
export async function initSslcommerz(order: SslOrder): Promise<{ url: string } | { error: string }> {
  if (!sslcommerzEnabled()) return { error: "SSLCommerz is not configured." };
  const body = new URLSearchParams({
    store_id: process.env.SSLCOMMERZ_STORE_ID ?? "",
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD ?? "",
    total_amount: String(order.total),
    currency: "BDT",
    tran_id: order.order_no,
    success_url: `${SITE_URL}/api/payments/sslcommerz/callback`,
    fail_url: `${SITE_URL}/api/payments/sslcommerz/callback`,
    cancel_url: `${SITE_URL}/api/payments/sslcommerz/callback`,
    ipn_url: `${SITE_URL}/api/payments/sslcommerz/callback`,
    cus_name: order.customer_name,
    cus_email: order.customer_email || "customer@ryzorabd.com",
    cus_phone: order.customer_phone,
    cus_add1: order.address,
    cus_city: order.district,
    cus_country: "Bangladesh",
    shipping_method: "Courier",
    product_name: order.items.map((i) => `${i.name} x${i.qty}`).join(", ").slice(0, 250),
    product_category: "General",
    product_profile: "general",
    num_of_item: String(order.items.reduce((s, i) => s + i.qty, 0)),
  });
  try {
    const res = await fetch(`${baseUrl()}/gwprocess/v4/api.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
    });
    const json = (await res.json()) as { status?: string; GatewayPageURL?: string; failedreason?: string };
    if (json.status === "SUCCESS" && json.GatewayPageURL) return { url: json.GatewayPageURL };
    return { error: json.failedreason || "SSLCommerz session could not be created." };
  } catch (error) {
    console.error("initSslcommerz failed", error);
    return { error: "SSLCommerz is not reachable right now." };
  }
}

/** Server-side validation of a transaction against SSLCommerz. */
export async function validateSslcommerz(valId: string): Promise<{ ok: boolean; amount?: number; tranId?: string; status?: string }> {
  if (!sslcommerzEnabled() || !valId) return { ok: false };
  try {
    const url = `${baseUrl()}/validator/api/validationserverAPI.php?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(
      process.env.SSLCOMMERZ_STORE_ID ?? "",
    )}&store_passwd=${encodeURIComponent(process.env.SSLCOMMERZ_STORE_PASSWORD ?? "")}&format=json`;
    const res = await fetch(url, { cache: "no-store" });
    const json = (await res.json()) as { status?: string; amount?: string; tran_id?: string; bank_tran_id?: string };
    return {
      ok: json.status === "VALID" || json.status === "VALIDATED",
      amount: json.amount ? Number(json.amount) : undefined,
      tranId: json.tran_id,
      status: json.status,
    };
  } catch (error) {
    console.error("validateSslcommerz failed", error);
    return { ok: false };
  }
}
