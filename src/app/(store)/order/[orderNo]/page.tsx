import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, PackageSearch } from "lucide-react";
import { getOrderByNo } from "@/lib/data/admin";
import { verifyOrderToken } from "@/lib/tokens";
import { getSessionUser } from "@/lib/auth";
import { formatDateTime, formatMoney } from "@/lib/format";
import { PAYMENT_LABEL, PAYMENT_STATUS_LABEL, BRAND } from "@/lib/constants";
import { ClearCartOnSuccess } from "@/components/store/clear-cart";

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false, follow: false },
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNo: string }>;
  searchParams: Promise<{ token?: string; payment?: string }>;
}) {
  const [{ orderNo }, sp] = await Promise.all([params, searchParams]);
  const tokenOk = verifyOrderToken(orderNo, sp.token);
  const order = await getOrderByNo(orderNo);

  let authorized = tokenOk;
  if (!authorized && order) {
    const user = await getSessionUser();
    authorized = Boolean(user && order.user_id && user.id === order.user_id);
  }

  const payment = sp.payment;
  const paymentMethod = order ? (order as unknown as { code?: string } & typeof order).payment_method : "";

  return (
    <div className="wrap max-w-3xl py-10">
      {authorized && order ? (
        <>
          <ClearCartOnSuccess />
          <div className="card overflow-hidden">
            <div className="flex flex-col items-center border-b border-line bg-mist/50 px-6 py-8 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white">
                {order.payment_status === "paid" ? <CheckCircle2 className="h-7 w-7" /> : <Clock className="h-7 w-7" />}
              </span>
              <h1 className="mt-4 text-2xl font-semibold tracking-tight">Thank you, {order.customer_name.split(" ")[0]}!</h1>
              <p className="mt-1.5 text-sm text-ink-soft">
                {payment === "success"
                  ? "Your payment was received. Your order is confirmed for processing."
                  : payment === "failed"
                    ? "Your payment did not complete. You can try again or choose another payment method."
                    : "Your order is received. Our team will contact you to confirm it."}
              </p>
              <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold">
                Order number: {order.order_no}
              </p>
            </div>

            <div className="space-y-6 p-6">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted">Placed on</dt>
                  <dd className="mt-0.5 font-medium">{formatDateTime(order.created_at)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Status</dt>
                  <dd className="mt-0.5 font-medium capitalize">{order.status}</dd>
                </div>
                <div>
                  <dt className="text-muted">Payment method</dt>
                  <dd className="mt-0.5 font-medium">{PAYMENT_LABEL[paymentMethod] ?? paymentMethod}</dd>
                </div>
                <div>
                  <dt className="text-muted">Payment status</dt>
                  <dd className="mt-0.5 font-medium">{PAYMENT_STATUS_LABEL[order.payment_status] ?? order.payment_status}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted">Deliver to</dt>
                  <dd className="mt-0.5 font-medium">
                    {order.customer_name} · {order.customer_phone}
                    <br />
                    {order.address}, {order.upazila}, {order.district}, {order.division}
                  </dd>
                </div>
              </dl>

              <ul className="divide-y divide-line rounded-xl border border-line">
                {(order.items ?? []).map((it) => (
                  <li key={it.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <span>
                      {it.name}
                      {it.variant_label ? <span className="text-muted"> · {it.variant_label}</span> : null}
                      <span className="text-muted"> × {it.qty}</span>
                    </span>
                    <span className="font-medium">{formatMoney(it.total)}</span>
                  </li>
                ))}
              </ul>

              <dl className="ml-auto max-w-xs space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
                {Number(order.discount) > 0 ? (
                  <div className="flex justify-between text-ember"><dt>Discount {order.coupon_code ? `(${order.coupon_code})` : ""}</dt><dd>−{formatMoney(order.discount)}</dd></div>
                ) : null}
                <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{Number(order.delivery_charge) === 0 ? "Free" : formatMoney(order.delivery_charge)}</dd></div>
                <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
              </dl>

              {order.payment_method !== "cod" && order.payment_status !== "paid" ? (
                <div className="rounded-xl bg-mist px-4 py-3 text-sm leading-relaxed text-ink-soft">
                  <p className="font-medium text-ink">Payment verification</p>
                  <p className="mt-1">
                    We received your payment reference <strong>{order.payment_ref || "—"}</strong>. Our team verifies it
                    against our {PAYMENT_LABEL[order.payment_method] ?? order.payment_method} account. You can check the
                    status any time on the{" "}
                    <Link href="/track" className="link-quiet">Track Order</Link> page with your order number and phone number.
                  </p>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <Link href="/track" className="btn btn-dark">
                  <PackageSearch className="h-4 w-4" /> Track this order
                </Link>
                <Link href="/products" className="btn btn-outline">Continue shopping</Link>
              </div>
              <p className="text-xs text-muted">
                Save your order number <strong>{order.order_no}</strong>. You need it, with your phone number, to track
                the order. Questions? Call {BRAND.phone}.
              </p>
            </div>
          </div>
        </>
      ) : (
        <div className="card px-6 py-12 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Order details</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
            For your privacy, order details open only from the confirmation link shown after checkout, or from your
            account when you are signed in. To check an order now, use the Track Order page with your order number and
            phone number.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/track" className="btn btn-dark">Track an order</Link>
            <Link href="/" className="btn btn-outline">Go to homepage</Link>
          </div>
        </div>
      )}
    </div>
  );
}
