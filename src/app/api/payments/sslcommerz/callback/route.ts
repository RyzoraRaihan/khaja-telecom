import { NextResponse } from "next/server";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/constants";
import { sslcommerzEnabled, validateSslcommerz } from "@/lib/sslcommerz";
import { orderToken } from "@/lib/tokens";

export const dynamic = "force-dynamic";

/**
 * SSLCommerz success / fail / cancel / IPN callback.
 * Always verifies the transaction with the SSLCommerz validation API and
 * checks that the paid amount matches the order total before marking it paid.
 */
async function handle(request: Request) {
  if (!hasServiceRole() || !sslcommerzEnabled()) {
    return NextResponse.redirect(`${SITE_URL}/checkout?payment=unavailable`);
  }
  let params: Record<string, string> = {};
  if (request.method === "POST") {
    const form = await request.formData();
    params = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  } else {
    params = Object.fromEntries(new URL(request.url).searchParams.entries());
  }

  const status = (params.status ?? "").toUpperCase();
  const tranId = params.tran_id ?? "";
  const valId = params.val_id ?? "";
  if (!tranId) return NextResponse.redirect(`${SITE_URL}/track`);

  try {
    const db = createAdminClient();
    const { data } = await db.from("ryzora_orders").select("id,order_no,total,payment_status").eq("order_no", tranId).limit(1);
    const order = (data?.[0] as { id: string; order_no: string; total: number; payment_status: string } | undefined) ?? null;
    if (!order) return NextResponse.redirect(`${SITE_URL}/track`);

    if (status === "VALID" || status === "VALIDATED") {
      const check = await validateSslcommerz(valId);
      const paidAmount = check.amount ?? Number(params.amount ?? 0);
      if (check.ok && check.tranId === order.order_no && Math.abs(paidAmount - Number(order.total)) < 0.01) {
        await db.from("ryzora_orders").update({ payment_status: "paid", payment_ref: valId }).eq("id", order.id);
        await db.from("ryzora_payments").insert({
          order_id: order.id,
          method: "sslcommerz",
          amount: Number(order.total),
          txn_id: valId,
          status: "paid",
          verified_at: new Date().toISOString(),
          notes: "Verified by SSLCommerz validation API",
        });
        return NextResponse.redirect(
          `${SITE_URL}/order/${encodeURIComponent(order.order_no)}?token=${orderToken(order.order_no)}&payment=success`,
        );
      }
      await db.from("ryzora_payments").upsert({
        order_id: order.id,
        method: "sslcommerz",
        amount: Number(order.total),
        txn_id: valId,
        status: "failed",
        notes: "Validation failed or amount mismatch",
      });
      return NextResponse.redirect(
        `${SITE_URL}/order/${encodeURIComponent(order.order_no)}?token=${orderToken(order.order_no)}&payment=failed`,
      );
    }

    if (status === "FAILED" || status === "CANCELLED" || status === "UNATTEMPTED") {
      await db.from("ryzora_orders").update({ payment_status: "failed" }).eq("id", order.id);
      return NextResponse.redirect(
        `${SITE_URL}/order/${encodeURIComponent(order.order_no)}?token=${orderToken(order.order_no)}&payment=failed`,
      );
    }
    return NextResponse.redirect(`${SITE_URL}/track`);
  } catch (error) {
    console.error("sslcommerz callback failed", error);
    return NextResponse.redirect(`${SITE_URL}/track`);
  }
}

export const GET = handle;
export const POST = handle;
