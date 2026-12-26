import Link from "next/link";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getOrders } from "@/lib/data/admin";
import { formatDateTime, formatMoney } from "@/lib/format";
import { ORDER_STATUSES, ORDER_STATUS_LABEL, PAYMENT_LABEL } from "@/lib/constants";
import { AdminPagination, EmptyState, PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const status = sp.status && ORDER_STATUSES.includes(sp.status as never) ? sp.status : "all";
  const page = Math.max(1, Number(sp.page) || 1);
  const result = await getOrders({ q: sp.q ?? "", status, page, perPage: 20 });
  const params: Record<string, string> = {};
  if (sp.q) params.q = sp.q;
  if (status !== "all") params.status = status;

  return (
    <>
      <PageHeader title="Orders" description={`${result.total} order${result.total === 1 ? "" : "s"} found.`} />

      <Panel>
        <div className="flex flex-col gap-3 border-b border-line p-4">
          <form method="get" action="/admin/orders" className="flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1">
              <label className="label" htmlFor="oq">Search</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input id="oq" name="q" defaultValue={sp.q ?? ""} className="field h-10 pl-9" placeholder="Order number, customer name or phone" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="ostatus">Status</label>
              <select id="ostatus" name="status" defaultValue={status} className="field h-10 w-40">
                <option value="all">All statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-dark btn-sm h-10">Filter</button>
            <Link href="/admin/orders" className="btn btn-outline btn-sm h-10">Clear</Link>
          </form>
          <div className="flex flex-wrap gap-1.5">
            <Link href="/admin/orders" className={`rounded-full border px-3 py-1 text-xs ${status === "all" ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>All</Link>
            {ORDER_STATUSES.map((s) => (
              <Link key={s} href={`/admin/orders?status=${s}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ""}`} className={`rounded-full border px-3 py-1 text-xs ${status === s ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>
                {ORDER_STATUS_LABEL[s]}
              </Link>
            ))}
          </div>
        </div>

        {!dbReady() ? (
          <div className="p-6"><EmptyState title="Database not configured" hint="Set the Supabase environment variables to see orders." /></div>
        ) : result.items.length === 0 ? (
          <div className="p-6"><EmptyState title="No orders found" hint="Orders placed on the storefront appear here." /></div>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th className={thCls}>Order</th>
                <th className={thCls}>Customer</th>
                <th className={thCls}>Payment</th>
                <th className={thCls}>Total</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Placed</th>
                <th className={thCls}>Action</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((o) => (
                <tr key={o.id} className="hover:bg-mist/30">
                  <td className={tdCls}><span className="font-medium">{o.order_no}</span></td>
                  <td className={tdCls}>
                    {o.customer_name}
                    <span className="block text-xs text-muted">{o.customer_phone} · {o.district}</span>
                  </td>
                  <td className={tdCls}>
                    {PAYMENT_LABEL[o.payment_method] ?? o.payment_method}
                    <span className="block"><StatusBadge status={o.payment_status} /></span>
                  </td>
                  <td className={`${tdCls} font-medium`}>{formatMoney(o.total)}</td>
                  <td className={tdCls}><StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} /></td>
                  <td className={`${tdCls} whitespace-nowrap text-xs text-muted`}>{formatDateTime(o.created_at)}</td>
                  <td className={tdCls}>
                    <Link href={`/admin/orders/${o.id}`} className="text-xs font-medium underline underline-offset-2 hover:text-ink">Manage</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
        <div className="px-4 pb-4">
          <AdminPagination basePath="/admin/orders" params={params} page={result.page} pages={result.pages} total={result.total} />
        </div>
      </Panel>
    </>
  );
}
