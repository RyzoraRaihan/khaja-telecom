"use client";

import { useActionState } from "react";
import { CheckCircle2, Circle, PackageSearch, Truck } from "lucide-react";
import { ActionForm, FormMessage } from "@/components/action-form";
import { subscribeNewsletter, sendContactMessage, trackOrder, type TrackState } from "@/app/actions/public";
import { formatDateTime, formatMoney } from "@/lib/format";
import { ORDER_STATUSES } from "@/lib/constants";

export function NewsletterForm() {
  return (
    <ActionForm
      action={subscribeNewsletter}
      className="flex w-full flex-col gap-2.5 sm:flex-row"
      buttonLabel="Subscribe"
      pendingText="Subscribing…"
      buttonClassName="btn btn-dark h-11 shrink-0 px-6"
    >
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <input id="newsletter-email" name="email" type="email" required placeholder="Your email address" className="field h-11 flex-1" />
    </ActionForm>
  );
}

export function ContactForm() {
  return (
    <ActionForm action={sendContactMessage} buttonLabel="Send message" pendingText="Sending…">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="c-name">Full name</label>
          <input id="c-name" name="name" className="field" required maxLength={80} />
        </div>
        <div>
          <label className="label" htmlFor="c-phone">Phone</label>
          <input id="c-phone" name="phone" className="field" inputMode="tel" maxLength={30} placeholder="01XXXXXXXXX" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="c-email">Email (optional)</label>
          <input id="c-email" name="email" type="email" className="field" maxLength={120} />
        </div>
        <div>
          <label className="label" htmlFor="c-subject">Subject</label>
          <input id="c-subject" name="subject" className="field" maxLength={120} placeholder="Order, product or delivery" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="c-message">Message</label>
        <textarea id="c-message" name="message" className="field" rows={5} required maxLength={2000} />
      </div>
    </ActionForm>
  );
}

const PIPELINE = ["pending", "confirmed", "processing", "shipped", "delivered"];

export function TrackForm({ initialOrderNo = "" }: { initialOrderNo?: string }) {
  const [state, formAction] = useActionState<TrackState | null, FormData>(trackOrder, null);
  const order = state?.ok ? state.order : undefined;

  return (
    <div className="space-y-8">
      <form action={formAction} className="card space-y-4 p-5 sm:p-6" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="t-order">Order number</label>
            <input
              id="t-order"
              name="order_no"
              className="field"
              defaultValue={initialOrderNo}
              placeholder="RYZ-261225-ABC123"
              required
              autoComplete="off"
            />
          </div>
          <div>
            <label className="label" htmlFor="t-phone">Phone number used at checkout</label>
            <input id="t-phone" name="phone" className="field" inputMode="tel" placeholder="01XXXXXXXXX" required />
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          For your privacy we ask for both the order number and the phone number. We never show your full address,
          email or payment details on this page.
        </p>
        {state && !state.ok ? <FormMessage state={{ ok: false, message: state.message }} /> : null}
        <button type="submit" className="btn btn-dark h-11 w-full sm:w-auto sm:px-8">
          <PackageSearch className="h-4 w-4" /> Track order
        </button>
      </form>

      {order ? (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-mist/60 p-5">
            <div>
              <p className="eyebrow">Order</p>
              <p className="mt-1 text-lg font-semibold">{order.order_no}</p>
              <p className="text-sm text-muted">
                Placed {formatDateTime(order.created_at)} · {order.customer_masked} · {order.district}
              </p>
            </div>
            <div className="text-right">
              <span className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white">{order.status_label}</span>
              <p className="mt-2 text-sm text-muted">
                {order.payment_method} · {order.payment_status_label}
              </p>
            </div>
          </div>

          <div className="p-5">
            {order.status === "cancelled" || order.status === "refunded" ? (
              <p className="rounded-xl bg-ember-soft px-4 py-3 text-sm text-ember">
                This order was {order.status_label.toLowerCase()}.
                {order.status === "refunded" ? " Any refund is handled by our team." : " Contact support for help."}
              </p>
            ) : (
              <ol className="grid grid-cols-5 gap-1.5">
                {PIPELINE.map((s, i) => {
                  const done = order.history.some((h) => h.status === s);
                  const currentIdx = PIPELINE.indexOf(order.status);
                  const reached = done || (currentIdx >= 0 && i <= currentIdx);
                  return (
                    <li key={s} className="text-center">
                      <div className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full border ${reached ? "border-ink bg-ink text-white" : "border-line bg-white text-muted"}`}>
                        {reached ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                      </div>
                      <p className={`mt-1.5 text-[11px] font-medium capitalize sm:text-xs ${reached ? "text-ink" : "text-muted"}`}>{s}</p>
                    </li>
                  );
                })}
              </ol>
            )}

            {order.courier || order.tracking_code ? (
              <p className="mt-4 inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm">
                <Truck className="h-4 w-4" />
                {order.courier ? <span className="font-medium">{order.courier}</span> : null}
                {order.tracking_code ? <span className="text-ink-soft">· {order.tracking_code}</span> : null}
              </p>
            ) : null}

            <ul className="mt-5 divide-y divide-line rounded-xl border border-line">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span>
                    {it.name}
                    {it.variant_label ? <span className="text-muted"> · {it.variant_label}</span> : null}
                    <span className="text-muted"> × {it.qty}</span>
                  </span>
                  <span className="font-medium">{formatMoney(it.total)}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
              {Number(order.discount) > 0 ? (
                <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd>−{formatMoney(order.discount)}</dd></div>
              ) : null}
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{Number(order.delivery_charge) === 0 ? "Free" : formatMoney(order.delivery_charge)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
            </dl>

            <div className="mt-5">
              <p className="eyebrow mb-2">History</p>
              <ul className="space-y-2 text-sm text-ink-soft">
                {order.history.map((h, i) => (
                  <li key={i} className="flex flex-wrap gap-x-2">
                    <span className="font-medium text-ink">{h.label}</span>
                    <span className="text-muted">· {formatDateTime(h.created_at)}</span>
                    {h.note ? <span>· {h.note}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export { ORDER_STATUSES };
