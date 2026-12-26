import Link from "next/link";
import { Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getCustomers } from "@/lib/data/admin";
import { formatDate, formatMoney } from "@/lib/format";
import { EmptyState, PageHeader, Panel, TableWrap, tdCls, thCls } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin("customers");
  const sp = await searchParams;
  const customers = dbReady() ? await getCustomers(sp.q ?? "") : [];

  return (
    <>
      <PageHeader title="Customers" description={`${customers.length} registered customer account${customers.length === 1 ? "" : "s"}.`} />
      <Panel>
        <form method="get" action="/admin/customers" className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <div className="min-w-[220px] flex-1">
            <label className="label" htmlFor="cq">Search</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input id="cq" name="q" defaultValue={sp.q ?? ""} className="field h-10 pl-9" placeholder="Name, email or phone" />
            </div>
          </div>
          <button type="submit" className="btn btn-dark btn-sm h-10">Search</button>
          <Link href="/admin/customers" className="btn btn-outline btn-sm h-10">Clear</Link>
        </form>

        {customers.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No customers found" hint="Registered storefront accounts appear here. Guest orders can be found in Orders." />
          </div>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th className={thCls}>Customer</th>
                <th className={thCls}>Phone</th>
                <th className={thCls}>Orders</th>
                <th className={thCls}>Total spent</th>
                <th className={thCls}>Joined</th>
                <th className={thCls}>Action</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-mist/30">
                  <td className={tdCls}>
                    <p className="font-medium">{c.full_name || "Unnamed customer"}</p>
                    <p className="text-xs text-muted">{c.email || "No email"}</p>
                  </td>
                  <td className={`${tdCls} text-ink-soft`}>{c.phone || "—"}</td>
                  <td className={tdCls}>{c.order_count}</td>
                  <td className={`${tdCls} font-medium`}>{formatMoney(c.total_spent)}</td>
                  <td className={`${tdCls} text-xs text-muted`}>{formatDate(c.created_at)}</td>
                  <td className={tdCls}>
                    <Link href={`/admin/customers/${c.id}`} className="text-xs font-medium underline underline-offset-2">View profile</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Panel>
    </>
  );
}
