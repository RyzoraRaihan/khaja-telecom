import "server-only";

/**
 * Optional transactional email via an HTTP API compatible with Resend.
 * When EMAIL_API_KEY is not set, the call is skipped and the caller continues.
 * Returns true only when the provider accepted the request.
 */
export async function sendEmail(params: { to: string; subject: string; html: string }): Promise<boolean> {
  const key = process.env.EMAIL_API_KEY;
  const from = process.env.EMAIL_FROM || "RYZORA <no-reply@ryzorabd.com>";
  if (!key || !params.to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [params.to], subject: params.subject, html: params.html }),
    });
    if (!res.ok) {
      console.error("sendEmail failed", res.status, await res.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (error) {
    console.error("sendEmail error", error);
    return false;
  }
}

export function orderEmailHtml(order: {
  order_no: string;
  customer_name: string;
  total: number;
  status: string;
  payment_method: string;
}): string {
  return `
  <div style="font-family:Arial,sans-serif;color:#111;max-width:560px;margin:0 auto">
    <h2 style="margin:0 0 4px">RYZORA</h2>
    <p style="margin:0 0 16px;color:#666">Make every choice a better one.</p>
    <p>Hello ${escapeHtml(order.customer_name)},</p>
    <p>Thank you for your order. We received it and will contact you shortly to confirm.</p>
    <table style="border-collapse:collapse;width:100%;margin:16px 0">
      <tr><td style="padding:6px 0;color:#666">Order number</td><td style="text-align:right;font-weight:bold">${escapeHtml(order.order_no)}</td></tr>
      <tr><td style="padding:6px 0;color:#666">Status</td><td style="text-align:right">${escapeHtml(order.status)}</td></tr>
      <tr><td style="padding:6px 0;color:#666">Payment</td><td style="text-align:right">${escapeHtml(order.payment_method)}</td></tr>
      <tr><td style="padding:6px 0;color:#666">Total</td><td style="text-align:right;font-weight:bold">৳${order.total.toLocaleString("en-US")}</td></tr>
    </table>
    <p>Track your order anytime at https://ryzorabd.com/track</p>
    <p style="color:#666;font-size:12px">RYZORA · Phone: 01886-996632</p>
  </div>`;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}
