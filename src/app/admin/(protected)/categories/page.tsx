import Link from "next/link";
import Image from "next/image";
import { requireAdmin } from "@/lib/auth";
import { dbReady } from "@/lib/data/admin";
import { createAdminClient } from "@/lib/supabase/server";
import { getCategories, getSubcategories } from "@/lib/data/catalog";
import { ActionForm } from "@/components/action-form";
import { PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { deleteCategory, deleteSubcategory, saveCategory, saveSubcategory } from "@/app/actions/admin/products";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requireAdmin("categories");
  const sp = await searchParams;
  const [categories, subcategories] = await Promise.all([getCategories(true), getSubcategories(undefined, true)]);

  const counts = new Map<string, number>();
  if (dbReady()) {
    try {
      const db = createAdminClient();
      const { data } = await db.from("ryzora_products").select("category_id,subcategory_id").limit(5000);
      for (const r of (data ?? []) as { category_id: string | null; subcategory_id: string | null }[]) {
        if (r.category_id) counts.set(`c:${r.category_id}`, (counts.get(`c:${r.category_id}`) ?? 0) + 1);
        if (r.subcategory_id) counts.set(`s:${r.subcategory_id}`, (counts.get(`s:${r.subcategory_id}`) ?? 0) + 1);
      }
    } catch {
      // counts stay empty
    }
  }

  return (
    <>
      <PageHeader title="Categories" description="Organise the catalogue. Categories appear in the header, home page and filters.">
        <Link href="/admin/products" className="btn btn-outline btn-sm">Products</Link>
      </PageHeader>

      {sp.notice ? <p className="mb-4 rounded-xl border border-line bg-white px-4 py-2.5 text-sm">Saved.</p> : null}
      {sp.error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{sp.error}</p> : null}

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Panel title={`Categories (${categories.length})`}>
          {categories.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">No categories yet. Add the first one on the right.</p>
          ) : (
            <ul className="divide-y divide-line">
              {categories.map((c) => (
                <li key={c.id} className="p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-mist text-lg">
                      {c.image_url ? (
                        <Image src={c.image_url} alt={c.name} width={44} height={44} className="h-full w-full object-cover" />
                      ) : (
                        c.icon || c.name.slice(0, 1).toUpperCase()
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted">/{c.slug} · {counts.get(`c:${c.id}`) ?? 0} products · order {c.sort_order}</p>
                    </div>
                    <StatusBadge status={c.is_active ? "active" : "inactive"} />
                    <form action={deleteCategory}>
                      <input type="hidden" name="id" value={c.id} />
                      <button type="submit" className="text-xs font-medium text-red-700 underline underline-offset-2">Delete</button>
                    </form>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-medium text-ink-soft hover:text-ink">Edit category</summary>
                    <div className="mt-3 rounded-xl bg-mist/50 p-4">
                      <ActionForm action={saveCategory} buttonLabel="Save category" buttonClassName="btn btn-dark btn-sm" pendingText="Saving…" className="space-y-3">
                        <input type="hidden" name="id" value={c.id} />
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="label">Name</label>
                            <input name="name" defaultValue={c.name} required className="field h-10" />
                          </div>
                          <div>
                            <label className="label">Slug</label>
                            <input name="slug" defaultValue={c.slug} className="field h-10" />
                          </div>
                          <div>
                            <label className="label">Icon (emoji)</label>
                            <input name="icon" defaultValue={c.icon ?? ""} className="field h-10" maxLength={8} />
                          </div>
                          <div>
                            <label className="label">Sort order</label>
                            <input name="sort_order" type="number" defaultValue={c.sort_order} className="field h-10" />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="label">Image URL</label>
                            <input name="image_url" defaultValue={c.image_url ?? ""} className="field h-10" placeholder="https://…" />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="label">Description</label>
                            <input name="description" defaultValue={c.description ?? ""} className="field h-10" maxLength={300} />
                          </div>
                        </div>
                        <label className="flex items-center gap-2 text-sm">
                          <input type="checkbox" name="is_active" value="1" defaultChecked={c.is_active} className="h-4 w-4 accent-black" /> Active
                        </label>
                      </ActionForm>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-5">
          <Panel title="Add category">
            <div className="p-4">
              <ActionForm action={saveCategory} buttonLabel="Add category" pendingText="Saving…" className="space-y-3">
                <div>
                  <label className="label" htmlFor="nc-name">Name *</label>
                  <input id="nc-name" name="name" required className="field h-10" maxLength={80} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label" htmlFor="nc-icon">Icon (emoji)</label>
                    <input id="nc-icon" name="icon" className="field h-10" maxLength={8} placeholder="📱" />
                  </div>
                  <div>
                    <label className="label" htmlFor="nc-sort">Sort order</label>
                    <input id="nc-sort" name="sort_order" type="number" defaultValue={0} className="field h-10" />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="nc-img">Image URL</label>
                  <input id="nc-img" name="image_url" className="field h-10" placeholder="https://…" />
                </div>
                <div>
                  <label className="label" htmlFor="nc-desc">Description</label>
                  <input id="nc-desc" name="description" className="field h-10" maxLength={300} />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="is_active" value="1" defaultChecked className="h-4 w-4 accent-black" /> Active
                </label>
              </ActionForm>
            </div>
          </Panel>

          <Panel title="Add subcategory">
            <div className="p-4">
              {categories.length === 0 ? (
                <p className="text-sm text-muted">Add a category first.</p>
              ) : (
                <ActionForm action={saveSubcategory} buttonLabel="Add subcategory" pendingText="Saving…" className="space-y-3">
                  <div>
                    <label className="label" htmlFor="ns-cat">Parent category *</label>
                    <select id="ns-cat" name="category_id" required className="field h-10" defaultValue="">
                      <option value="">Select category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label" htmlFor="ns-name">Name *</label>
                      <input id="ns-name" name="name" required className="field h-10" maxLength={80} />
                    </div>
                    <div>
                      <label className="label" htmlFor="ns-sort">Sort order</label>
                      <input id="ns-sort" name="sort_order" type="number" defaultValue={0} className="field h-10" />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="is_active" value="1" defaultChecked className="h-4 w-4 accent-black" /> Active
                  </label>
                </ActionForm>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <div className="mt-5">
        <Panel title={`Subcategories (${subcategories.length})`}>
          {subcategories.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">No subcategories yet.</p>
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <th className={thCls}>Subcategory</th>
                  <th className={thCls}>Parent category</th>
                  <th className={thCls}>Products</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Action</th>
                </tr>
              </thead>
              <tbody>
                {subcategories.map((s) => {
                  const parent = categories.find((c) => c.id === s.category_id);
                  return (
                    <tr key={s.id}>
                      <td className={tdCls}>
                        <p className="font-medium">{s.name}</p>
                        <p className="text-xs text-muted">/{s.slug}</p>
                      </td>
                      <td className={`${tdCls} text-ink-soft`}>{parent?.name ?? "—"}</td>
                      <td className={tdCls}>{counts.get(`s:${s.id}`) ?? 0}</td>
                      <td className={tdCls}><StatusBadge status={s.is_active ? "active" : "inactive"} /></td>
                      <td className={tdCls}>
                        <form action={deleteSubcategory}>
                          <input type="hidden" name="id" value={s.id} />
                          <button type="submit" className="text-xs font-medium text-red-700 underline underline-offset-2">Delete</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          )}
        </Panel>
      </div>
    </>
  );
}
