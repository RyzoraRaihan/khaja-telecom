import { NextResponse } from "next/server";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/server";
import { evaluateCoupon } from "@/lib/pricing";
import { sanitizeSearch } from "@/lib/format";
import type { Coupon } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Validates a coupon code for the cart preview. The order RPC re-validates at checkout. */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { code?: string; subtotal?: number };
    const code = sanitizeSearch(String(body.code ?? "")).toUpperCase();
    const subtotal = Number(body.subtotal ?? 0);
    if (!code) return NextResponse.json({ ok: false, reason: "Enter a coupon code." }, { status: 400 });
    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      return NextResponse.json({ ok: false, reason: "Add items to your cart first." }, { status: 400 });
    }
    if (!hasServiceRole()) {
      return NextResponse.json({ ok: false, reason: "Coupons are not configured yet." }, { status: 503 });
    }
    const db = createAdminClient();
    const { data } = await db.from("ryzora_coupons").select("*").ilike("code", code).limit(1);
    const coupon = (data?.[0] as Coupon | undefined) ?? null;
    const result = evaluateCoupon(coupon, subtotal);
    if (!result.ok) return NextResponse.json({ ok: false, reason: result.reason }, { status: 200 });
    return NextResponse.json({ ok: true, code: coupon?.code, discount: result.discount });
  } catch {
    return NextResponse.json({ ok: false, reason: "Could not check this coupon." }, { status: 400 });
  }
}
