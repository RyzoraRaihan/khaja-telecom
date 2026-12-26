import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getDashboardData } from "@/lib/data/admin";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_LABEL } from "@/lib/constants";
import { BarChart, EmptyState, PageHeader, Panel, StatCard, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin("dashboard");
  const sp = await searchParams;
  const d = await getDashboardData();
  const orders = d.orders;

  if (!dbReady()) {
    return (
      <>
        <PageHeader title="Dashboard" description="Overview of RYZORA sales, orders and stock." />
        <EmptyState
          title="Dashboard data is not available yet"
          hint="Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY, then run supabase/migrations/20261225000001_ryzora_ecommerce.sql in the Supabase SQL editor."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Dashboard" description="Live overview of RYZORA sales, orders, stock and customers.">
        <Link href="/admin/orders?status=pending" className="btn btn-outline btn-sm">Pending orders</Link>
        <Link href="/admin/products/new" className="btn btn-dark btn-sm">Add product</Link>
      </PageHeader>

      {sp.error === "forbidden" ? (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          Your role does not allow that page.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total revenue" value={formatMoney(d.revenue)} hint="All non-cancelled orders" />
        <StatCard label="Today's sales" value={formatMoney(d.todaySales)} hint={`${d.todayOrders} order${d.todayOrders === 1 ? "" : "s"} today`} />
        <StatCard label="Total orders" value={formatNumber(d.totalOrders)} hint={`${orders.pending ?? 0} pending`} />
        <StatCard label="Unverified payments" value={formatNumber(d.unverifiedPayments)} tone={d.unverifiedPayments > 0 ? "warn" : "default"} hint="Wallet payments to check" />
        <StatCard label="Total customers" value={formatNumber(d.totalCustomers)} hint="Registered accounts" />
        <StatCard label="Total products" value={formatNumber(d.totalProducts)} hint="In catalogue" />
        <StatCard label="Low stock" value={formatNumber(d.lowStock.length)} tone={d.lowStock.length > 0 ? "danger" : "default"} hint="At or below alert level" />
        <StatCard label="Delivered" value={formatNumber(orders.delivered ?? 0)} tone="good" hint={`${orders.cancelled ?? 0} cancelled`} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className="card flex items-center justify-between px-4 py-3 transition-shadow hover:shadow-md">
            <span className="text-xs font-medium text-muted">{ORDER_STATUS_LABEL[s]}</span>
            <span className="text-lg font-semibold">{orders[s] ?? 0}</span>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Revenue · last 14 days" description="Orders that are not cancelled or refunded">
          <div className="p-5">
            {d.series.length > 0 ? <BarChart data={d.series} /> : <p className="text-sm text-muted">No data yet.</p>}
          </div>
        </Panel>
        <Panel title="Best-selling products" description="By quantity across all order items">
          {d.bestSellers.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">No orders yet. Best sellers appear here after the first order.</p>
          ) : (
            <ul className="divide-y divide-line">
              {d.bestSellers.map((b, i) => (
                <li key={b.name} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mist text-xs font-semibold">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{b.name}</span>
                  <span className="text-xs text-muted">{b.qty} sold</span>
                  <span className="w-20 text-right font-medium">{formatMoney(b.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Panel
          title="Recent orders"
          action={<Link href="/admin/orders" className="inline-flex items-center gap-1 text-xs font-medium hover:underline">View all <ArrowRight className="h-3.5 w-3.5" /></Link>}
        >
          {d.recentOrders.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">No orders yet. Share your store link to get the first one.</p>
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
                </tr>
              </thead>
              <tbody>
                {d.recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-mist/40">
                    <td className={tdCls}>
                      <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline underline-offset-2">{o.order_no}</Link>
                    </td>
                    <td className={tdCls}>
                      {o.customer_name}
                      <span className="block text-xs text-muted">{o.customer_phone}</span>
                    </td>
                    <td className={tdCls}>
                      {PAYMENT_LABEL[o.payment_method] ?? o.payment_method}
                      <span className="block text-xs text-muted capitalize">{o.payment_status.replace(/_/g, " ")}</span>
                    </td>
                    <td className={`${tdCls} font-medium`}>{formatMoney(o.total)}</td>
                    <td className={tdCls}><StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} /></td>
                    <td className={`${tdCls} whitespace-nowrap text-xs text-muted`}>{formatDateTime(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Panel>

        <Panel
          title="Low stock alerts"
          action={<Link href="/admin/inventory" className="inline-flex items-center gap-1 text-xs font-medium hover:underline">Inventory <ArrowRight className="h-3.5 w-3.5" /></Link>}
        >
          {d.lowStock.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">All products are above their low-stock level.</p>
          ) : (
            <ul className="divide-y divide-line">
              {d.lowStock.slice(0, 8).map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <AlertTriangle className={`h-4 w-4 shrink-0 ${p.stock <= 0 ? "text-red-600" : "text-amber-600"}`} />
                  <Link href={`/admin/products/${p.id}/edit`} className="min-w-0 flex-1 truncate font-medium hover:underline">{p.name}</Link>
                  <span className={`text-xs font-medium ${p.stock <= 0 ? "text-red-700" : "text-amber-700"}`}>
                    {p.stock <= 0 ? "Out of stock" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
