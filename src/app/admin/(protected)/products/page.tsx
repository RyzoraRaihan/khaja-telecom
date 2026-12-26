import Link from "next/link";
import Image from "next/image";
import { Plus, Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { dbReady } from "@/lib/data/admin";
import { createAdminClient } from "@/lib/supabase/server";
import { mapProduct, getCategories } from "@/lib/data/catalog";
import { effectivePrice } from "@/lib/pricing";
import { formatMoney, sanitizeSearch } from "@/lib/format";
import { AdminPagination, EmptyState, PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { deleteProduct, bulkProducts } from "@/app/actions/admin/products";

export const dynamic = "force-dynamic";

const NOTICES: Record<string, string> = {
  created: "Product created.",
  updated: "Product saved.",
  deleted: "Product deleted.",
  deactivated_has_orders: "The product has order history, so it was deactivated instead of deleted.",
  bulk_activated: "Selected products activated.",
  bulk_deactivated: "Selected products deactivated.",
  bulk_featured: "Selected products marked as featured.",
  bulk_unfeatured: "Selected products removed from featured.",
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; status?: string; stock?: string; page?: string; notice?: string; error?: string }>;
}) {
  await requireAdmin("products");
  const sp = await searchParams;
  const q = sanitizeSearch(sp.q ?? "");
  const categoryFilter = sp.category ?? "";
  const status = sp.status ?? "";
  const stock = sp.stock ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  const perPage = 20;

  const categories = await getCategories(true);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  let items: ReturnType<typeof mapProduct>[] = [];
  let total = 0;
  if (dbReady()) {
    try {
      const db = createAdminClient();
      let query = db
        .from("ryzora_products")
        .select("*", { count: "exact" })
        .order("updated_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (q) query = query.or(`name.ilike.%${q}%,sku.ilike.%${q}%,brand.ilike.%${q}%`);
      if (categoryFilter) query = query.eq("category_id", categoryFilter);
      if (status === "active") query = query.eq("is_active", true);
      if (status === "inactive") query = query.eq("is_active", false);
      if (stock === "out") query = query.lte("stock", 0);
      if (stock === "low") query = query.gt("stock", 0).lte("stock", 5);
      query = query.range((page - 1) * perPage, page * perPage - 1);
      const { data, count, error } = await query;
      if (!error) {
        items = (data ?? []).map((r) => mapProduct(r as Record<string, unknown>, catMap));
        total = count ?? items.length;
      }
    } catch (error) {
      console.error("admin products query failed", error);
    }
  }
  const pages = Math.max(0, Math.ceil(total / perPage));
  const params: Record<string, string> = {};
  for (const key of ["q", "category", "status", "stock"] as const) if (sp[key]) params[key] = String(sp[key]);
  const bulkNotice = sp.notice?.startsWith("bulk_deleted_") ? "Bulk delete done. Products with order history were deactivated, the rest were deleted." : NOTICES[sp.notice ?? ""];

  return (
    <>
      <PageHeader title="Products" description={`${total} product${total === 1 ? "" : "s"} in the catalogue.`}>
        <Link href="/admin/categories" className="btn btn-outline btn-sm">Categories</Link>
        <Link href="/admin/products/new" className="btn btn-dark btn-sm"><Plus className="h-4 w-4" /> Add product</Link>
      </PageHeader>

      {bulkNotice ? <p className="mb-4 rounded-xl border border-line bg-white px-4 py-2.5 text-sm">{bulkNotice}</p> : null}
      {sp.error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{sp.error}</p> : null}

      <Panel>
        <form method="get" action="/admin/products" className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <div className="min-w-[200px] flex-1">
            <label className="label" htmlFor="fq">Search</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input id="fq" name="q" defaultValue={sp.q ?? ""} className="field h-10 pl-9" placeholder="Name, SKU or brand" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="fcat">Category</label>
            <select id="fcat" name="category" defaultValue={categoryFilter} className="field h-10 w-44">
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="fstatus">Status</label>
            <select id="fstatus" name="status" defaultValue={status} className="field h-10 w-36">
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="fstock">Stock</label>
            <select id="fstock" name="stock" defaultValue={stock} className="field h-10 w-36">
              <option value="">All</option>
              <option value="low">Low (1–5)</option>
              <option value="out">Out of stock</option>
            </select>
          </div>
          <button type="submit" className="btn btn-dark btn-sm h-10">Filter</button>
          <Link href="/admin/products" className="btn btn-outline btn-sm h-10">Clear</Link>
        </form>

        {items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No products found"
              hint={sp.q || categoryFilter || status || stock ? "Try clearing the filters." : "Add your first product, or import existing items from the old POS table."}
              action={<Link href="/admin/products/new" className="btn btn-dark btn-sm">Add product</Link>}
            />
          </div>
        ) : (
          <form action={bulkProducts}>
            <div className="flex flex-wrap items-center gap-2 border-b border-line bg-mist/40 px-4 py-2.5 text-sm">
              <label htmlFor="bulk_action" className="text-xs text-muted">Bulk action:</label>
              <select id="bulk_action" name="bulk_action" className="field h-9 w-44 text-[13px]" defaultValue="">
                <option value="">Choose…</option>
                <option value="activate">Activate</option>
                <option value="deactivate">Deactivate</option>
                <option value="feature">Mark featured</option>
                <option value="unfeature">Remove featured</option>
                <option value="delete">Delete (safe)</option>
              </select>
              <button type="submit" className="btn btn-dark btn-sm h-9">Apply to selected</button>
              <span className="text-xs text-muted">Tick products in the table first. Products with orders are deactivated, never deleted.</span>
            </div>
            <TableWrap>
              <thead>
                <tr>
                  <th className={`${thCls} w-10`}><span className="sr-only">Select</span></th>
                  <th className={thCls}>Product</th>
                  <th className={thCls}>Category</th>
                  <th className={thCls}>Price</th>
                  <th className={thCls}>Stock</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => {
                  const price = effectivePrice(p);
                  return (
                    <tr key={p.id} className="hover:bg-mist/30">
                      <td className={tdCls}>
                        <input type="checkbox" name="ids" value={p.id} className="h-4 w-4 accent-black" aria-label={`Select ${p.name}`} />
                      </td>
                      <td className={tdCls}>
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-mist">
                            {p.images[0] ? (
                              <Image src={p.images[0]} alt={p.name} fill sizes="48px" className="object-cover" />
                            ) : (
                              <span className="flex h-full items-center justify-center text-sm font-semibold text-line">{p.name.slice(0, 1)}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{p.name}</p>
                            <p className="text-xs text-muted">{p.sku || "No SKU"}{p.brand ? ` · ${p.brand}` : ""}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`${tdCls} text-ink-soft`}>{p.category_name ?? "—"}</td>
                      <td className={tdCls}>
                        <span className="font-medium">{formatMoney(price)}</span>
                        {p.offer_price && p.offer_price > 0 && p.offer_price < p.sale_price ? (
                          <span className="block text-xs text-muted line-through">{formatMoney(p.sale_price)}</span>
                        ) : null}
                      </td>
                      <td className={tdCls}>
                        <span className={p.stock <= 0 ? "font-medium text-red-700" : p.stock <= (p.min_stock || 5) ? "font-medium text-amber-700" : ""}>
                          {p.stock}
                        </span>
                      </td>
                      <td className={tdCls}>
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge status={p.is_active ? "active" : "inactive"} label={p.is_active ? "Active" : "Inactive"} />
                          {p.featured ? <StatusBadge status="processing" label="Featured" /> : null}
                        </div>
                      </td>
                      <td className={tdCls}>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                          <Link href={`/admin/products/${p.id}/edit`} className="underline underline-offset-2 hover:text-ink">Edit</Link>
                          {p.is_active ? (
                            <Link href={`/product/${p.slug}`} target="_blank" className="text-ink-soft underline underline-offset-2">View</Link>
                          ) : null}
                          <button type="submit" formAction={deleteProduct} name="id" value={p.id} className="text-red-700 underline underline-offset-2">Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          </form>
        )}
        <div className="px-4 pb-4">
          <AdminPagination basePath="/admin/products" params={params} page={page} pages={pages} total={total} />
        </div>
      </Panel>
    </>
  );
}
