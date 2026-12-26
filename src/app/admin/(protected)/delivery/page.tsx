import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getOrders } from "@/lib/data/admin";
import { getDeliveryLocations } from "@/lib/data/catalog";
import { getSettings, deliveryChargesFrom } from "@/lib/settings";
import { formatDateTime, formatMoney } from "@/lib/format";
import { DIVISIONS, ORDER_STATUS_LABEL } from "@/lib/constants";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { addUpazila, deleteDistrict, deleteUpazila, saveDeliveryCharges, saveDistrict } from "@/app/actions/admin/settings";

export const dynamic = "force-dynamic";

export default async function AdminDeliveryPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requireAdmin("delivery");
  const sp = await searchParams;
  const [settings, locations, shipmentsRes] = await Promise.all([
    getSettings(),
    getDeliveryLocations(),
    dbReady() ? getOrders({ perPage: 100, status: "shipped" }) : Promise.resolve({ items: [], total: 0, page: 1, pages: 0 }),
  ]);
  const charges = deliveryChargesFrom(settings);
  const upazilaCount = new Map<number, number>();
  for (const u of locations.upazilas) upazilaCount.set(u.district_id, (upazilaCount.get(u.district_id) ?? 0) + 1);
  const shipments = shipmentsRes.items.filter((o) => o.tracking_code || o.courier || o.status === "shipped");

  return (
    <>
      <PageHeader title="Delivery" description="Charges, district and upazila coverage, and shipments in transit." />
      {sp.notice ? <p className="mb-4 rounded-xl border border-line bg-white px-4 py-2.5 text-sm">Saved.</p> : null}
      {sp.error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{sp.error}</p> : null}

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel title="Delivery charges" description="Used by the order engine on every checkout. The server always recalculates.">
          <div className="p-5">
            <ActionForm action={saveDeliveryCharges} buttonLabel="Save charges" pendingText="Saving…" className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">Dhaka charge (৳)</label>
                  <input name="delivery_dhaka_charge" type="number" min="0" step="1" defaultValue={charges.dhaka} required className="field h-10" />
                </div>
                <div>
                  <label className="label">Outside Dhaka (৳)</label>
                  <input name="delivery_outside_charge" type="number" min="0" step="1" defaultValue={charges.outside} required className="field h-10" />
                </div>
                <div>
                  <label className="label">Free delivery from (৳)</label>
                  <input name="delivery_free_threshold" type="number" min="0" step="1" defaultValue={charges.freeThreshold} required className="field h-10" />
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                Current rule: Dhaka {formatMoney(charges.dhaka)}, outside Dhaka {formatMoney(charges.outside)}, free when the amount after discount is{" "}
                {formatMoney(charges.freeThreshold)} or more.
              </p>
            </ActionForm>
          </div>
        </Panel>

        <Panel title="Add district" description="Districts appear in the checkout dropdown, grouped by division.">
          <div className="p-5">
            <ActionForm action={saveDistrict} buttonLabel="Save district" pendingText="Saving…" className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">Division *</label>
                  <select name="division" required className="field h-10" defaultValue="">
                    <option value="">Select</option>
                    {DIVISIONS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">District name *</label>
                  <input name="name" required className="field h-10" maxLength={60} />
                </div>
                <div>
                  <label className="label">Custom charge (৳)</label>
                  <input name="charge" type="number" min="0" step="1" className="field h-10" placeholder="Default rule" />
                </div>
              </div>
            </ActionForm>
          </div>
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Panel title={`Districts (${locations.districts.length})`} description="Add upazilas so customers can pick from a list at checkout.">
          {locations.districts.length === 0 ? (
            <div className="p-6"><EmptyState title="No districts" hint="Run the migration to load the 64 districts of Bangladesh." /></div>
          ) : (
            <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
              {locations.districts.map((d) => (
                <li key={d.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="w-24 shrink-0 text-xs text-muted">{d.division}</span>
                    <span className="min-w-0 flex-1 font-medium">{d.name}</span>
                    <span className="text-xs text-muted">
                      {upazilaCount.get(d.id) ?? 0} upazila{(upazilaCount.get(d.id) ?? 0) === 1 ? "" : "s"}
                      {d.charge != null ? ` · custom ${formatMoney(d.charge)}` : ""}
                    </span>
                    <form action={deleteDistrict}>
                      <input type="hidden" name="id" value={d.id} />
                      <button type="submit" className="text-xs text-red-700 underline underline-offset-2">Delete</button>
                    </form>
                  </div>
                  <details className="mt-1.5">
                    <summary className="cursor-pointer text-xs font-medium text-ink-soft hover:text-ink">Add upazila</summary>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <ActionForm action={addUpazila} hideButton className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="district_id" value={d.id} />
                        <input name="name" required className="field h-9 w-52 text-[13px]" placeholder="Upazila / thana name" maxLength={80} />
                        <button type="submit" className="btn btn-dark btn-sm h-9">Add</button>
                      </ActionForm>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {locations.upazilas
                        .filter((u) => u.district_id === d.id)
                        .map((u) => (
                          <span key={u.id} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-xs">
                            {u.name}
                            <form action={deleteUpazila}>
                              <input type="hidden" name="id" value={u.id} />
                              <button type="submit" className="text-red-600" aria-label={`Remove ${u.name}`}>×</button>
                            </form>
                          </span>
                        ))}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={`Shipments in transit (${shipments.length})`} description="Orders marked shipped with courier or tracking info">
          {shipments.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">No shipped orders yet.</p>
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <th className={thCls}>Order</th>
                  <th className={thCls}>Customer</th>
                  <th className={thCls}>Courier / Tracking</th>
                  <th className={thCls}>Shipped</th>
                  <th className={thCls}>Action</th>
                </tr>
              </thead>
              <tbody>
                {shipments.map((o) => (
                  <tr key={o.id}>
                    <td className={`${tdCls} font-medium`}>{o.order_no}</td>
                    <td className={tdCls}>{o.customer_name}<span className="block text-xs text-muted">{o.district}</span></td>
                    <td className={`${tdCls} text-xs text-ink-soft`}>{o.courier || "—"}<span className="block text-muted">{o.tracking_code || "No tracking code"}</span></td>
                    <td className={`${tdCls} text-xs text-muted`}>{formatDateTime(o.updated_at || o.created_at)}</td>
                    <td className={tdCls}><Link href={`/admin/orders/${o.id}`} className="text-xs font-medium underline underline-offset-2">Manage</Link></td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
          <div className="border-t border-line px-5 py-3">
            <Link href="/admin/orders?status=shipped" className="text-xs font-medium underline underline-offset-2">
              View all shipped orders ({ORDER_STATUS_LABEL.shipped})
            </Link>
          </div>
        </Panel>
      </div>
    </>
  );
}
