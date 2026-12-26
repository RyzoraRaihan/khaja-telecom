import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getCustomerDetail } from "@/lib/data/admin";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/constants";
import { EmptyState, PageHeader, Panel, StatCard, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("customers");
  const { id } = await params;
  if (!dbReady()) notFound();
  const { profile, orders } = await getCustomerDetail(id);
  if (!profile) notFound();

  return (
    <>
      <PageHeader title={profile.full_name || "Customer profile"} description={profile.email || undefined}>
        <Link href="/admin/customers" className="btn btn-outline btn-sm">All customers</Link>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Orders" value={profile.order_count} />
        <StatCard label="Total spent" value={formatMoney(profile.total_spent)} />
        <StatCard label="Phone" value={profile.phone || "—"} />
        <StatCard label="Joined" value={formatDate(profile.created_at)} />
      </div>

      <div className="mt-5">
        <Panel title="Order history">
          {orders.length === 0 ? (
            <div className="p-6"><EmptyState title="No orders yet" hint="This customer has not ordered with the account or phone number." /></div>
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <th className={thCls}>Order</th>
                  <th className={thCls}>Placed</th>
                  <th className={thCls}>Total</th>
                  <th className={thCls}>Payment</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className={`${tdCls} font-medium`}>{o.order_no}</td>
                    <td className={`${tdCls} text-xs text-muted`}>{formatDateTime(o.created_at)}</td>
                    <td className={`${tdCls} font-medium`}>{formatMoney(o.total)}</td>
                    <td className={tdCls}><StatusBadge status={o.payment_status} label={PAYMENT_STATUS_LABEL[o.payment_status]} /></td>
                    <td className={tdCls}><StatusBadge status={o.status} label={ORDER_STATUS_LABEL[o.status]} /></td>
                    <td className={tdCls}>
                      <Link href={`/admin/orders/${o.id}`} className="text-xs font-medium underline underline-offset-2">Open</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Panel>
      </div>
    </>
  );
}
