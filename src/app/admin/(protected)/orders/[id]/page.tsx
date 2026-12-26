import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, Truck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getOrderById } from "@/lib/data/admin";
import { formatDateTime, formatMoney } from "@/lib/format";
import { NEXT_STATUSES, ORDER_STATUS_LABEL, PAYMENT_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/constants";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { updateOrderStatus, updateOrderTracking, updatePaymentStatus, verifyPayment } from "@/app/actions/admin/orders";

export const dynamic = "force-dynamic";

type PaymentRow = { id: string; method: string; amount: number; txn_id: string | null; sender_number: string | null; status: string; notes: string | null; created_at: string };

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAdmin("orders");
  const { id } = await params;
  if (!dbReady()) notFound();
  const order = await getOrderById(id);
  if (!order) notFound();
  const payments = ((order as unknown as { payments?: PaymentRow[] }).payments ?? []) as PaymentRow[];
  const nextStatuses = NEXT_STATUSES[order.status] ?? [];
  const canPayments = ["owner", "admin", "manager"].includes(ctx.member.role);

  return (
    <>
      <PageHeader title={`Order ${order.order_no}`} description={`Placed ${formatDateTime(order.created_at)} · ${order.customer_name}`}>
        <Link href={`/invoice/${order.order_no}`} target="_blank" className="btn btn-outline btn-sm"><Printer className="h-4 w-4" /> Invoice</Link>
        <Link href={`/shipping-label/${order.order_no}`} target="_blank" className="btn btn-outline btn-sm"><Truck className="h-4 w-4" /> Shipping label</Link>
        <Link href="/admin/orders" className="btn btn-outline btn-sm">All orders</Link>
      </PageHeader>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <Panel title="Items" action={<StatusBadge status={order.status} label={ORDER_STATUS_LABEL[order.status]} />}>
            <TableWrap>
              <thead>
                <tr>
                  <th className={thCls}>Product</th>
                  <th className={thCls}>Price</th>
                  <th className={thCls}>Qty</th>
                  <th className={thCls}>Total</th>
                </tr>
              </thead>
              <tbody>
                {(order.items ?? []).map((it) => (
                  <tr key={it.id}>
                    <td className={tdCls}>
                      <p className="font-medium">{it.name}</p>
                      <p className="text-xs text-muted">
                        {it.variant_label ? `${it.variant_label} · ` : ""}{it.sku || "No SKU"}
                      </p>
                    </td>
                    <td className={tdCls}>{formatMoney(it.price)}</td>
                    <td className={tdCls}>{it.qty}</td>
                    <td className={`${tdCls} font-medium`}>{formatMoney(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
            <dl className="ml-auto max-w-xs space-y-1.5 px-5 py-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
              {Number(order.discount) > 0 ? (
                <div className="flex justify-between text-ember"><dt>Discount {order.coupon_code ? `(${order.coupon_code})` : ""}</dt><dd>−{formatMoney(order.discount)}</dd></div>
              ) : null}
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{Number(order.delivery_charge) === 0 ? "Free" : formatMoney(order.delivery_charge)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
            </dl>
          </Panel>

          <Panel title="Customer and delivery">
            <div className="grid gap-4 p-5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted">Customer</p>
                <p className="mt-1 font-medium">{order.customer_name}</p>
                <p className="text-ink-soft">{order.customer_phone}</p>
                {order.customer_email ? <p className="text-ink-soft">{order.customer_email}</p> : null}
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <a href={`tel:${order.customer_phone}`} className="link-quiet">Call</a>
                  <a href={`https://wa.me/880${order.customer_phone.replace(/^0/, "")}`} target="_blank" rel="noopener noreferrer" className="link-quiet">WhatsApp</a>
                  {order.user_id ? <Link href={`/admin/customers/${order.user_id}`} className="link-quiet">Customer profile</Link> : null}
                </div>
              </div>
              <div>
                <p className="text-xs text-muted">Delivery address</p>
                <p className="mt-1 text-ink-soft">{order.address}</p>
                <p className="text-ink-soft">{order.upazila}, {order.district}, {order.division}</p>
                {order.note ? <p className="mt-2 rounded-lg bg-mist px-3 py-2 text-ink-soft">Note: {order.note}</p> : null}
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-muted">Payment</p>
                <p className="mt-1">
                  <span className="font-medium">{PAYMENT_LABEL[order.payment_method] ?? order.payment_method}</span>{" "}
                  <StatusBadge status={order.payment_status} label={PAYMENT_STATUS_LABEL[order.payment_status]} />
                </p>
                {order.payment_ref ? <p className="mt-1 text-xs text-muted">Reference / TrxID: {order.payment_ref}</p> : null}
              </div>
            </div>
          </Panel>

          {payments.length > 0 ? (
            <Panel title="Payment transactions" description="Verify wallet payments before shipping">
              <ul className="divide-y divide-line">
                {payments.map((p) => (
                  <li key={p.id} className="space-y-3 p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-medium">{PAYMENT_LABEL[p.method] ?? p.method} · {formatMoney(p.amount)}</p>
                        <p className="text-xs text-muted">
                          TrxID: {p.txn_id || "—"} · Sender: {p.sender_number || "—"} · {formatDateTime(p.created_at)}
                        </p>
                        {p.notes ? <p className="mt-1 text-xs text-ink-soft">{p.notes}</p> : null}
                      </div>
                      <StatusBadge status={p.status} />
                    </div>
                    {p.status === "pending" && canPayments ? (
                      <div className="flex flex-wrap gap-2">
                        <ActionForm action={verifyPayment} hideButton className="flex flex-1 flex-wrap items-center gap-2">
                          <input type="hidden" name="payment_id" value={p.id} />
                          <input type="hidden" name="order_id" value={order.id} />
                          <input name="notes" className="field h-9 min-w-[160px] flex-1 text-[13px]" placeholder="Verification note (optional)" />
                          <button type="submit" name="decision" value="approve" className="btn btn-dark btn-sm h-9">Approve payment</button>
                          <button type="submit" name="decision" value="reject" className="btn btn-danger btn-sm h-9">Reject</button>
                        </ActionForm>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          <Panel title="Status history">
            <ul className="space-y-2.5 p-5 text-sm">
              {(order.history ?? []).map((h, i) => (
                <li key={h.id ?? i} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium">{ORDER_STATUS_LABEL[h.status] ?? h.status}</span>
                  <span className="text-xs text-muted">{formatDateTime(h.created_at)}{h.changed_by_name ? ` · ${h.changed_by_name}` : ""}</span>
                  {h.note ? <span className="w-full text-xs text-ink-soft">{h.note}</span> : null}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Update order status" description="Each step is recorded. Stock is restored once on cancel or refund.">
            <div className="space-y-4 p-5">
              {nextStatuses.length === 0 ? (
                <p className="rounded-xl bg-mist px-4 py-3 text-sm text-ink-soft">
                  This order is {ORDER_STATUS_LABEL[order.status]?.toLowerCase()} and has no further status changes.
                </p>
              ) : (
                <ActionForm action={updateOrderStatus} buttonLabel="Update status" pendingText="Updating…" className="space-y-3">
                  <input type="hidden" name="order_id" value={order.id} />
                  <div>
                    <label className="label" htmlFor="st">New status *</label>
                    <select id="st" name="status" required className="field h-10" defaultValue={nextStatuses[0]}>
                      {nextStatuses.map((s) => (
                        <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label" htmlFor="courier">Courier</label>
                      <input id="courier" name="courier" defaultValue={order.courier ?? ""} placeholder="e.g. Pathao, Steadfast" className="field h-10" maxLength={60} />
                    </div>
                    <div>
                      <label className="label" htmlFor="tracking">Tracking code</label>
                      <input id="tracking" name="tracking_code" defaultValue={order.tracking_code ?? ""} className="field h-10" maxLength={80} />
                    </div>
                  </div>
                  <div>
                    <label className="label" htmlFor="note">Note (optional)</label>
                    <input id="note" name="note" placeholder="Reason or customer note" className="field h-10" maxLength={300} />
                  </div>
                </ActionForm>
              )}
            </div>
          </Panel>

          <Panel title="Tracking information" description="Shown on the Track Order page">
            <div className="p-5">
              <ActionForm action={updateOrderTracking} buttonLabel="Save tracking" pendingText="Saving…" className="space-y-3">
                <input type="hidden" name="order_id" value={order.id} />
                <div>
                  <label className="label" htmlFor="tcourier">Courier</label>
                  <input id="tcourier" name="courier" defaultValue={order.courier ?? ""} className="field h-10" maxLength={60} />
                </div>
                <div>
                  <label className="label" htmlFor="ttrack">Tracking code</label>
                  <input id="ttrack" name="tracking_code" defaultValue={order.tracking_code ?? ""} className="field h-10" maxLength={80} />
                </div>
              </ActionForm>
            </div>
          </Panel>

          <Panel title="Payment status" description="Manual correction after checking with the customer">
            <div className="p-5">
              <ActionForm action={updatePaymentStatus} buttonLabel="Save payment status" pendingText="Saving…" className="space-y-3">
                <input type="hidden" name="order_id" value={order.id} />
                <select name="payment_status" defaultValue={order.payment_status} className="field h-10">
                  <option value="unpaid">Unpaid</option>
                  <option value="pending_verification">Pending verification</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
                <p className="text-xs leading-relaxed text-muted">
                  Prefer the Approve payment button on the transaction when a wallet payment exists. This form is for COD
                  and corrections.
                </p>
              </ActionForm>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
