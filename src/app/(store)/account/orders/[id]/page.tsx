import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDateTime, formatMoney } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AccountOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/account/orders/${id}`);
  const sb = await createSessionClient();

  const { data: orderRows } = await sb.from("ryzora_orders").select("*").eq("id", id).eq("user_id", user.id).limit(1);
  const order = orderRows?.[0];
  if (!order) notFound();

  const [{ data: items }, { data: history }] = await Promise.all([
    sb.from("ryzora_order_items").select("*").eq("order_id", id),
    sb.from("ryzora_order_status_history").select("*").eq("order_id", id).order("created_at"),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/account/orders" className="text-sm link-quiet">← All orders</Link>
          <h2 className="mt-1 text-xl font-semibold">{order.order_no}</h2>
          <p className="text-sm text-muted">Placed {formatDateTime(order.created_at)}</p>
        </div>
        <span className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white">
          {ORDER_STATUS_LABEL[order.status] ?? order.status}
        </span>
      </div>

      <div className="card p-5">
        <p className="eyebrow mb-3">Items</p>
        <ul className="divide-y divide-line">
          {(items ?? []).map((it: { id: string; name: string; variant_label: string | null; qty: number; price: number; total: number; slug: string | null }) => (
            <li key={it.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span>
                {it.slug ? (
                  <Link href={`/product/${it.slug}`} className="font-medium hover:underline underline-offset-2">{it.name}</Link>
                ) : (
                  <span className="font-medium">{it.name}</span>
                )}
                {it.variant_label ? <span className="text-muted"> · {it.variant_label}</span> : null}
                <span className="block text-xs text-muted">{formatMoney(it.price)} × {it.qty}</span>
              </span>
              <span className="font-semibold">{formatMoney(it.total)}</span>
            </li>
          ))}
        </ul>

        <dl className="ml-auto mt-4 max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
          {Number(order.discount) > 0 ? <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd>−{formatMoney(order.discount)}</dd></div> : null}
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{Number(order.delivery_charge) === 0 ? "Free" : formatMoney(order.delivery_charge)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
        </dl>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="card p-5 text-sm">
          <p className="eyebrow mb-3">Delivery</p>
          <p className="font-medium">{order.customer_name} · {order.customer_phone}</p>
          <p className="mt-1 text-ink-soft">{order.address}, {order.upazila}, {order.district}, {order.division}</p>
          {order.courier || order.tracking_code ? (
            <p className="mt-3 rounded-xl bg-mist px-3.5 py-2.5">
              {order.courier ? <span className="font-medium">{order.courier}</span> : null}
              {order.tracking_code ? <span className="text-ink-soft"> · {order.tracking_code}</span> : null}
            </p>
          ) : null}
        </div>
        <div className="card p-5 text-sm">
          <p className="eyebrow mb-3">Payment</p>
          <p className="font-medium">{PAYMENT_LABEL[order.payment_method] ?? order.payment_method}</p>
          <p className="mt-1 text-ink-soft">Status: {PAYMENT_STATUS_LABEL[order.payment_status] ?? order.payment_status}</p>
          {order.payment_ref ? <p className="mt-1 text-ink-soft">Reference: {order.payment_ref}</p> : null}
        </div>
      </div>

      <div className="card p-5">
        <p className="eyebrow mb-3">Status history</p>
        <ul className="space-y-2 text-sm">
          {(history ?? []).map((h: { id: string; status: string; note: string | null; created_at: string }, i: number) => (
            <li key={h.id ?? i} className="flex flex-wrap gap-x-2">
              <span className="font-medium">{ORDER_STATUS_LABEL[h.status] ?? h.status}</span>
              <span className="text-muted">· {formatDateTime(h.created_at)}</span>
              {h.note ? <span className="text-ink-soft">· {h.note}</span> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
