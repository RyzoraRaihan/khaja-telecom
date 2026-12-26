import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getCoupons } from "@/lib/data/admin";
import { formatDate, formatMoney } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { deleteCoupon, saveCoupon } from "@/app/actions/admin/marketing";

export const dynamic = "force-dynamic";

function CouponFields() {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Code *</label>
          <input name="code" required minLength={3} maxLength={30} className="field h-10 uppercase" placeholder="SAVE10" />
        </div>
        <div>
          <label className="label">Type *</label>
          <select name="type" className="field h-10" defaultValue="percent">
            <option value="percent">Percentage (%)</option>
            <option value="fixed">Fixed amount (৳)</option>
          </select>
        </div>
        <div>
          <label className="label">Value *</label>
          <input name="value" type="number" step="0.01" min="0.01" required className="field h-10" placeholder="10" />
        </div>
        <div>
          <label className="label">Minimum order (৳)</label>
          <input name="min_order" type="number" step="0.01" min="0" defaultValue={0} className="field h-10" />
        </div>
        <div>
          <label className="label">Max discount (৳, percent only)</label>
          <input name="max_discount" type="number" step="0.01" min="0" className="field h-10" placeholder="No limit" />
        </div>
        <div>
          <label className="label">Usage limit (total)</label>
          <input name="usage_limit" type="number" min="1" step="1" className="field h-10" placeholder="No limit" />
        </div>
        <div>
          <label className="label">Starts at</label>
          <input name="starts_at" type="datetime-local" className="field h-10" />
        </div>
        <div>
          <label className="label">Expires at</label>
          <input name="expires_at" type="datetime-local" className="field h-10" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Description (internal)</label>
          <input name="description" maxLength={200} className="field h-10" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" value="1" defaultChecked className="h-4 w-4 accent-black" /> Active
      </label>
    </>
  );
}

export default async function AdminCouponsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requireAdmin("coupons");
  const sp = await searchParams;
  const coupons = dbReady() ? await getCoupons() : [];

  return (
    <>
      <PageHeader title="Coupons" description="Percentage and fixed discounts with limits and expiry dates." />
      {sp.notice ? <p className="mb-4 rounded-xl border border-line bg-white px-4 py-2.5 text-sm">Saved.</p> : null}
      {sp.error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{sp.error}</p> : null}

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <Panel title={`Coupons (${coupons.length})`}>
          {coupons.length === 0 ? (
            <div className="p-6"><EmptyState title="No coupons yet" hint="Create a coupon on the right. Customers enter it in the cart or at checkout." /></div>
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <th className={thCls}>Code</th>
                  <th className={thCls}>Discount</th>
                  <th className={thCls}>Conditions</th>
                  <th className={thCls}>Used</th>
                  <th className={thCls}>Expires</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Action</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td className={`${tdCls} font-semibold uppercase`}>{c.code}</td>
                    <td className={tdCls}>{c.type === "percent" ? `${c.value}%` : formatMoney(c.value)}{c.type === "percent" && c.max_discount ? <span className="block text-xs text-muted">max {formatMoney(c.max_discount)}</span> : null}</td>
                    <td className={`${tdCls} text-xs text-ink-soft`}>
                      Min order {formatMoney(c.min_order)}
                      {c.usage_limit ? <span className="block">Limit {c.usage_limit}</span> : null}
                    </td>
                    <td className={tdCls}>{c.used_count}</td>
                    <td className={`${tdCls} text-xs text-muted`}>{c.expires_at ? formatDate(c.expires_at) : "Never"}</td>
                    <td className={tdCls}><StatusBadge status={c.active ? "active" : "inactive"} /></td>
                    <td className={tdCls}>
                      <Link href={`/admin/coupons/${c.id}`} className="mr-3 text-xs font-medium underline underline-offset-2">Edit</Link>
                      <form action={deleteCoupon} className="inline">
                        <input type="hidden" name="id" value={c.id} />
                        <button type="submit" className="text-xs font-medium text-red-700 underline underline-offset-2">Delete</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Panel>

        <Panel title="Create coupon">
          <div className="p-4">
            <ActionForm action={saveCoupon} buttonLabel="Create coupon" pendingText="Saving…" className="space-y-3">
              <CouponFields />
            </ActionForm>
          </div>
        </Panel>
      </div>
    </>
  );
}
