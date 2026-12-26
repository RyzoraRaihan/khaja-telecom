"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/audit";
import { ORDER_STATUS_LABEL } from "@/lib/constants";
import type { ActionState } from "@/components/action-form";

function errText(message: string): string {
  const m = message.toUpperCase();
  if (m.includes("NO_CHANGE")) return "This order already has that status.";
  if (m.includes("INVALID_TRANSITION")) return "That status change is not allowed from the current status.";
  if (m.includes("FORBIDDEN")) return "Your role cannot change orders.";
  if (m.includes("ORDER_NOT_FOUND")) return "Order not found.";
  return "Could not update the order. Please try again.";
}

export async function updateOrderStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("orders");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const orderId = String(formData.get("order_id") ?? "");
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 300);
  const tracking = String(formData.get("tracking_code") ?? "").trim().slice(0, 80);
  const courier = String(formData.get("courier") ?? "").trim().slice(0, 60);
  if (!orderId || !status) return { ok: false, message: "Missing order or status." };

  const db = createAdminClient();
  const { data, error } = await db.rpc("ryzora_admin_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_actor: ctx.user.id,
    p_note: note || null,
    p_tracking_code: tracking || null,
    p_courier: courier || null,
  });
  if (error) return { ok: false, message: errText(error.message) };

  const result = data as { order_no?: string; status?: string } | null;
  await logActivity(ctx, `order.status.${status}`, "ryzora_orders", orderId, {
    order_no: result?.order_no,
    note,
    tracking_code: tracking || null,
    courier: courier || null,
  });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return { ok: true, message: `Order ${result?.order_no ?? ""} marked as ${ORDER_STATUS_LABEL[status] ?? status}.` };
}

export async function updateOrderTracking(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("orders");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const orderId = String(formData.get("order_id") ?? "");
  const courier = String(formData.get("courier") ?? "").trim().slice(0, 60) || null;
  const tracking = String(formData.get("tracking_code") ?? "").trim().slice(0, 80) || null;
  if (!orderId) return { ok: false, message: "Missing order." };
  const db = createAdminClient();
  const { error } = await db
    .from("ryzora_orders")
    .update({ courier, tracking_code: tracking, updated_at: new Date().toISOString() })
    .eq("id", orderId);
  if (error) return { ok: false, message: "Could not save tracking information." };
  await logActivity(ctx, "order.tracking_update", "ryzora_orders", orderId, { courier, tracking_code: tracking });
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true, message: "Tracking information saved." };
}

export async function updatePaymentStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("orders");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const orderId = String(formData.get("order_id") ?? "");
  const paymentStatus = String(formData.get("payment_status") ?? "");
  if (!["unpaid", "pending_verification", "paid", "failed", "refunded"].includes(paymentStatus)) {
    return { ok: false, message: "Invalid payment status." };
  }
  if (!orderId) return { ok: false, message: "Missing order." };
  const db = createAdminClient();
  const { error } = await db
    .from("ryzora_orders")
    .update({ payment_status: paymentStatus, updated_at: new Date().toISOString() })
    .eq("id", orderId);
  if (error) return { ok: false, message: "Could not update payment status." };
  await logActivity(ctx, "order.payment_status", "ryzora_orders", orderId, { payment_status: paymentStatus });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/payments");
  return { ok: true, message: `Payment status set to ${paymentStatus.replace(/_/g, " ")}.` };
}

export async function verifyPayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("payments");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const paymentId = String(formData.get("payment_id") ?? "");
  const orderId = String(formData.get("order_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 300);
  if (!paymentId || !orderId) return { ok: false, message: "Missing payment or order." };
  const db = createAdminClient();
  const now = new Date().toISOString();

  if (decision === "approve") {
    const { data: paymentRows } = await db.from("ryzora_payments").select("id,amount").eq("id", paymentId).limit(1);
    const payment = paymentRows?.[0] as { id: string; amount: number } | undefined;
    if (!payment) return { ok: false, message: "Payment record not found." };
    const { error: pe } = await db
      .from("ryzora_payments")
      .update({ status: "paid", verified_by: ctx.user.id, verified_at: now, notes: notes || null })
      .eq("id", paymentId);
    if (pe) return { ok: false, message: "Could not update the payment record." };
    const { error: oe } = await db
      .from("ryzora_orders")
      .update({ payment_status: "paid", updated_at: now })
      .eq("id", orderId);
    if (oe) return { ok: false, message: "Payment saved, but the order status could not be updated." };
    await logActivity(ctx, "payment.approve", "ryzora_payments", paymentId, { order_id: orderId, notes });
    revalidatePath("/admin/payments");
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: true, message: "Payment verified. The order is marked paid." };
  }
  if (decision === "reject") {
    const { error } = await db
      .from("ryzora_payments")
      .update({ status: "failed", verified_by: ctx.user.id, verified_at: now, notes: notes || "Rejected by admin" })
      .eq("id", paymentId);
    if (error) return { ok: false, message: "Could not reject the payment." };
    await db.from("ryzora_orders").update({ payment_status: "failed", updated_at: now }).eq("id", orderId);
    await logActivity(ctx, "payment.reject", "ryzora_payments", paymentId, { order_id: orderId, notes });
    revalidatePath("/admin/payments");
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: true, message: "Payment marked as failed. Contact the customer to resolve it." };
  }
  return { ok: false, message: "Choose approve or reject." };
}
