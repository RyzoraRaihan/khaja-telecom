import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getInventory } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Panel, StatCard, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { adjustStock } from "@/app/actions/admin/products";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  await requireAdmin("inventory");
  const { products, logs } = dbReady() ? await getInventory() : { products: [], logs: [] };
  const out = products.filter((p) => p.stock <= 0);
  const low = products.filter((p) => p.stock > 0 && p.stock <= (p.min_stock || 5));
  const totalUnits = products.reduce((s, p) => s + p.stock, 0);
  const stockValue = products.reduce((s, p) => s + p.stock * (p.purchase_price ?? 0), 0);

  return (
    <>
      <PageHeader title="Inventory" description="Live stock levels, adjustments and full movement history." />

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Products tracked" value={products.length} />
        <StatCard label="Units in stock" value={totalUnits} />
        <StatCard label="Low stock" value={low.length} tone={low.length ? "warn" : "default"} />
        <StatCard label="Out of stock" value={out.length} tone={out.length ? "danger" : "default"} hint={`Cost value ${stockValue.toLocaleString("en-US")} ৳`} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Panel title="Stock adjustments" description="Every change writes a stock log record">
            <div className="p-5">
              {!dbReady() ? (
                <p className="text-sm text-muted">Database not configured.</p>
              ) : (
                <ActionForm action={adjustStock} buttonLabel="Apply adjustment" pendingText="Saving…" className="space-y-3">
                  <div>
                    <label className="label" htmlFor="as-prod">Product *</label>
                    <select id="as-prod" name="product_id" required className="field h-10" defaultValue="">
                      <option value="">Select product</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>{p.name} — stock {p.stock}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="label" htmlFor="as-mode">Type</label>
                      <select id="as-mode" name="mode" className="field h-10" defaultValue="in">
                        <option value="in">Stock in (+)</option>
                        <option value="out">Stock out (−)</option>
                        <option value="set">Set exact stock</option>
                      </select>
                    </div>
                    <div>
                      <label className="label" htmlFor="as-qty">Quantity *</label>
                      <input id="as-qty" name="qty" type="number" min="0" step="1" required className="field h-10" />
                    </div>
                    <div>
                      <label className="label" htmlFor="as-note">Note</label>
                      <input id="as-note" name="note" className="field h-10" maxLength={200} placeholder="New stock received" />
                    </div>
                  </div>
                </ActionForm>
              )}
            </div>
          </Panel>

          <Panel title="Stock movement history" description="Latest 60 movements (online orders, edits and adjustments)">
            {logs.length === 0 ? (
              <p className="px-5 py-8 text-sm text-muted">No stock movements recorded yet.</p>
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <th className={thCls}>Date</th>
                    <th className={thCls}>Product</th>
                    <th className={thCls}>Type</th>
                    <th className={thCls}>Change</th>
                    <th className={thCls}>Before → After</th>
                    <th className={thCls}>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l, i) => {
                    const type = String(l.type ?? "");
                    return (
                      <tr key={String(l.id ?? i)}>
                        <td className={`${tdCls} whitespace-nowrap text-xs text-muted`}>{formatDateTime(String(l.created_at ?? ""))}</td>
                        <td className={tdCls}>{String(l.product_name ?? "—")}</td>
                        <td className={tdCls}><StatusBadge status={type === "IN" ? "active" : type === "OUT" ? "cancelled" : "pending"} label={type} /></td>
                        <td className={`${tdCls} font-medium ${Number(l.qty) < 0 ? "text-red-700" : "text-emerald-700"}`}>
                          {Number(l.qty) > 0 ? "+" : ""}{String(l.qty ?? 0)}
                        </td>
                        <td className={`${tdCls} text-ink-soft`}>{String(l.stock_before ?? "—")} → {String(l.stock_after ?? "—")}</td>
                        <td className={`${tdCls} text-xs text-muted`}>{String(l.note ?? "")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </TableWrap>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          {(out.length > 0 || low.length > 0) && (
            <Panel title="Alerts">
              <ul className="divide-y divide-line">
                {[...out, ...low].slice(0, 15).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <Link href={`/admin/products/${p.id}/edit`} className="min-w-0 flex-1 truncate font-medium hover:underline">{p.name}</Link>
                    <span className={`text-xs font-medium ${p.stock <= 0 ? "text-red-700" : "text-amber-700"}`}>
                      {p.stock <= 0 ? "Out of stock" : `Low: ${p.stock}`}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="All products by stock">
            {products.length === 0 ? (
              <div className="p-6"><EmptyState title="No products yet" action={<Link href="/admin/products/new" className="btn btn-dark btn-sm">Add product</Link>} /></div>
            ) : (
              <ul className="max-h-[520px] divide-y divide-line overflow-y-auto">
                {products.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                    <Link href={`/admin/products/${p.id}/edit`} className="min-w-0 flex-1 truncate hover:underline">{p.name}</Link>
                    <span className={`w-10 text-right text-xs font-medium ${p.stock <= 0 ? "text-red-700" : p.stock <= (p.min_stock || 5) ? "text-amber-700" : ""}`}>
                      {p.stock}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
