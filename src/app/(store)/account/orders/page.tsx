import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDate, formatMoney } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const user = await requireUser("/account/orders");
  const sb = await createSessionClient();
  const { data: orders } = await sb
    .from("ryzora_orders")
    .select("id,order_no,status,payment_status,total,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const list = orders ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">My orders</h2>
        <Link href="/track" className="text-sm link-quiet">Track an order</Link>
      </div>
      {list.length === 0 ? (
        <div className="card px-6 py-12 text-center">
          <p className="text-sm text-muted">You have not placed an order yet.</p>
          <Link href="/products" className="btn btn-dark mt-5">Start shopping</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((o: { id: string; order_no: string; status: string; payment_status: string; total: number; created_at: string }) => (
            <li key={o.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-semibold">{o.order_no}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {formatDate(o.created_at)} · {PAYMENT_STATUS_LABEL[o.payment_status] ?? o.payment_status}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-mist px-3 py-1 text-xs font-medium">{ORDER_STATUS_LABEL[o.status] ?? o.status}</span>
                <span className="text-sm font-semibold">{formatMoney(o.total)}</span>
                <Link href={`/account/orders/${o.id}`} className="btn btn-outline btn-sm">Details</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
