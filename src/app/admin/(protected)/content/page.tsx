import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getActivityLogs, getContactMessages, getBanners, getAllPosts, getReviewsAdmin, getPagesAdmin } from "@/lib/data/adminContent";
import { formatDateTime } from "@/lib/format";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { deleteBanner, moderateReview, saveBanner, toggleMessageHandled } from "@/app/actions/admin/marketing";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "banners", label: "Banners" },
  { key: "reviews", label: "Reviews" },
  { key: "messages", label: "Messages" },
];

function BannerFields({ banner }: { banner?: { id: string; placement: string; title: string | null; subtitle: string | null; eyebrow: string | null; image_url: string | null; link_url: string | null; cta_label: string | null; sort_order: number; active: boolean } }) {
  return (
    <>
      {banner ? <input type="hidden" name="id" value={banner.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Placement *</label>
          <select name="placement" defaultValue={banner?.placement ?? "hero"} className="field h-10">
            <option value="hero">Hero slider</option>
            <option value="promo">Promo banner (home)</option>
            <option value="strip">Strip (reserved)</option>
          </select>
        </div>
        <div>
          <label className="label">Sort order</label>
          <input name="sort_order" type="number" defaultValue={banner?.sort_order ?? 0} className="field h-10" />
        </div>
        <div>
          <label className="label">Eyebrow</label>
          <input name="eyebrow" defaultValue={banner?.eyebrow ?? ""} maxLength={60} className="field h-10" placeholder="New season" />
        </div>
        <div>
          <label className="label">CTA label</label>
          <input name="cta_label" defaultValue={banner?.cta_label ?? ""} maxLength={40} className="field h-10" placeholder="Shop now" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Title</label>
          <input name="title" defaultValue={banner?.title ?? ""} maxLength={160} className="field h-10" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Subtitle</label>
          <input name="subtitle" defaultValue={banner?.subtitle ?? ""} maxLength={300} className="field h-10" />
        </div>
        <div>
          <label className="label">Image URL</label>
          <input name="image_url" defaultValue={banner?.image_url ?? ""} maxLength={500} className="field h-10" placeholder="https://…" />
        </div>
        <div>
          <label className="label">Link URL</label>
          <input name="link_url" defaultValue={banner?.link_url ?? ""} maxLength={300} className="field h-10" placeholder="/products" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" value="1" defaultChecked={banner?.active ?? true} className="h-4 w-4 accent-black" /> Active
      </label>
    </>
  );
}

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; notice?: string; error?: string }>;
}) {
  await requireAdmin("content");
  const sp = await searchParams;
  const tab = TABS.some((t) => t.key === sp.tab) ? sp.tab! : "banners";
  const ready = dbReady();
  const [banners, reviews, messages, posts, pages] = await Promise.all([
    ready ? getBanners() : Promise.resolve([]),
    ready ? getReviewsAdmin() : Promise.resolve([]),
    ready ? getContactMessages() : Promise.resolve([]),
    ready ? getAllPosts() : Promise.resolve([]),
    ready ? getPagesAdmin() : Promise.resolve([]),
  ]);
  void getActivityLogs;

  return (
    <>
      <PageHeader title="Website content" description="Control banners, blog posts, static pages, reviews and contact messages.">
        <Link href="/admin/content/posts" className="btn btn-outline btn-sm">Blog posts ({posts.length})</Link>
        <Link href="/admin/content/pages/about" className="btn btn-outline btn-sm">Edit pages</Link>
      </PageHeader>

      {sp.notice ? <p className="mb-4 rounded-xl border border-line bg-white px-4 py-2.5 text-sm">Saved.</p> : null}
      {sp.error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{sp.error}</p> : null}

      <div className="mb-5 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/content?tab=${t.key}`} className={`rounded-full border px-4 py-2 text-sm ${tab === t.key ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "banners" ? (
        <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
          <Panel title={`Banners (${banners.length})`}>
            {banners.length === 0 ? (
              <div className="p-6"><EmptyState title="No banners yet" hint="Until you add a hero banner, the home page shows the default RYZORA brand banner." /></div>
            ) : (
              <ul className="divide-y divide-line">
                {banners.map((b) => (
                  <li key={b.id} className="p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs uppercase tracking-wide text-muted">{b.placement}</p>
                        <p className="truncate font-medium">{b.title || "(no title)"}</p>
                        <p className="truncate text-xs text-muted">{b.subtitle || b.link_url || "—"} · order {b.sort_order}</p>
                      </div>
                      <StatusBadge status={b.active ? "active" : "inactive"} />
                      <form action={deleteBanner}>
                        <input type="hidden" name="id" value={b.id} />
                        <button type="submit" className="text-xs font-medium text-red-700 underline underline-offset-2">Delete</button>
                      </form>
                    </div>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs font-medium text-ink-soft hover:text-ink">Edit banner</summary>
                      <div className="mt-3 rounded-xl bg-mist/50 p-4">
                        <ActionForm action={saveBanner} buttonLabel="Save banner" buttonClassName="btn btn-dark btn-sm" pendingText="Saving…" className="space-y-3">
                          <BannerFields banner={b} />
                        </ActionForm>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Add banner">
            <div className="p-4">
              <ActionForm action={saveBanner} buttonLabel="Add banner" pendingText="Saving…" className="space-y-3">
                <BannerFields />
              </ActionForm>
            </div>
          </Panel>
        </div>
      ) : null}

      {tab === "reviews" ? (
        <Panel title={`Product reviews (${reviews.length})`} description="Approve reviews before they appear on the storefront">
          {reviews.length === 0 ? (
            <div className="p-6"><EmptyState title="No reviews yet" hint="Signed-in customers can submit reviews from product pages." /></div>
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <th className={thCls}>Product</th>
                  <th className={thCls}>Reviewer</th>
                  <th className={thCls}>Rating</th>
                  <th className={thCls}>Review</th>
                  <th className={thCls}>Status</th>
                  <th className={thCls}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => (
                  <tr key={r.id}>
                    <td className={tdCls}>{r.product_name}</td>
                    <td className={tdCls}>{r.reviewer_name}<span className="block text-xs text-muted">{formatDateTime(r.created_at)}</span></td>
                    <td className={tdCls}>{r.rating} / 5</td>
                    <td className={`${tdCls} max-w-sm text-xs text-ink-soft`}>
                      {r.title ? <span className="block font-medium text-ink">{r.title}</span> : null}
                      {r.body}
                    </td>
                    <td className={tdCls}><StatusBadge status={r.status} /></td>
                    <td className={tdCls}>
                      <form action={moderateReview} className="flex flex-wrap gap-2 text-xs font-medium">
                        <input type="hidden" name="id" value={r.id} />
                        {r.status !== "approved" ? <button name="decision" value="approve" className="text-emerald-700 underline underline-offset-2">Approve</button> : null}
                        {r.status !== "rejected" ? <button name="decision" value="reject" className="text-amber-700 underline underline-offset-2">Reject</button> : null}
                        <button name="decision" value="delete" className="text-red-700 underline underline-offset-2">Delete</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Panel>
      ) : null}

      {tab === "messages" ? (
        <Panel title={`Contact messages (${messages.length})`}>
          {messages.length === 0 ? (
            <div className="p-6"><EmptyState title="No messages yet" hint="Messages sent from the Contact page appear here." /></div>
          ) : (
            <ul className="divide-y divide-line">
              {messages.map((m) => (
                <li key={String(m.id)} className="p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{String(m.name ?? "")} <span className="font-normal text-muted">· {String(m.phone ?? m.email ?? "")}</span></p>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted">{formatDateTime(String(m.created_at ?? ""))}</span>
                      <StatusBadge status={m.handled ? "active" : "pending"} label={m.handled ? "Handled" : "New"} />
                      <form action={toggleMessageHandled}>
                        <input type="hidden" name="id" value={String(m.id)} />
                        <input type="hidden" name="handled" value={m.handled ? "0" : "1"} />
                        <button type="submit" className="text-xs font-medium underline underline-offset-2">{m.handled ? "Mark as new" : "Mark handled"}</button>
                      </form>
                    </div>
                  </div>
                  {m.subject ? <p className="mt-1 font-medium text-ink-soft">{String(m.subject)}</p> : null}
                  <p className="mt-1 whitespace-pre-line text-ink-soft">{String(m.message ?? "")}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ) : null}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Panel title="Static pages" description="About, FAQ, policies and more. Built-in text is used until you save custom content.">
          <ul className="divide-y divide-line text-sm">
            {["about", "contact", "faq", "privacy-policy", "terms-and-conditions", "return-refund-policy", "shipping-policy"].map((slug) => {
              const saved = pages.find((p) => p.slug === slug);
              return (
                <li key={slug} className="flex items-center justify-between px-5 py-3">
                  <span>
                    <span className="font-medium capitalize">{slug.replace(/-/g, " ")}</span>
                    <span className="ml-2 text-xs text-muted">{saved ? `custom · ${formatDateTime(saved.updated_at)}` : "built-in text"}</span>
                  </span>
                  <Link href={`/admin/content/pages/${slug}`} className="text-xs font-medium underline underline-offset-2">Edit</Link>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Blog posts" action={<Link href="/admin/content/posts/new" className="btn btn-dark btn-sm">New post</Link>}>
          <ul className="divide-y divide-line text-sm">
            {posts.slice(0, 6).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 px-5 py-3">
                <Link href={`/admin/content/posts/${p.id}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{p.title}</Link>
                <StatusBadge status={p.published ? "active" : "inactive"} label={p.published ? "Published" : "Draft"} />
              </li>
            ))}
            {posts.length === 0 ? <li className="px-5 py-6 text-muted">No posts yet.</li> : null}
          </ul>
        </Panel>
      </div>
    </>
  );
}
