import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { dbReady, getAllPosts } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";
import { EmptyState, PageHeader, Panel, StatusBadge, TableWrap, tdCls, thCls } from "@/components/admin/ui";
import { deletePost } from "@/app/actions/admin/marketing";

export const dynamic = "force-dynamic";

export default async function AdminPostsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requireAdmin("content");
  const sp = await searchParams;
  const posts = dbReady() ? await getAllPosts() : [];

  return (
    <>
      <PageHeader title="Blog posts" description="Articles shown on /blog. Drafts stay hidden from customers.">
        <Link href="/admin/content" className="btn btn-outline btn-sm">Website content</Link>
        <Link href="/admin/content/posts/new" className="btn btn-dark btn-sm">New post</Link>
      </PageHeader>
      {sp.notice ? <p className="mb-4 rounded-xl border border-line bg-white px-4 py-2.5 text-sm">Saved.</p> : null}
      {sp.error ? <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{sp.error}</p> : null}
      <Panel>
        {posts.length === 0 ? (
          <div className="p-6"><EmptyState title="No posts yet" hint="Write a buying guide or store update for your customers." action={<Link href="/admin/content/posts/new" className="btn btn-dark btn-sm">New post</Link>} /></div>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <th className={thCls}>Title</th>
                <th className={thCls}>Slug</th>
                <th className={thCls}>Status</th>
                <th className={thCls}>Updated</th>
                <th className={thCls}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td className={`${tdCls} font-medium`}>{p.title}</td>
                  <td className={`${tdCls} text-xs text-muted`}>/blog/{p.slug}</td>
                  <td className={tdCls}><StatusBadge status={p.published ? "active" : "inactive"} label={p.published ? "Published" : "Draft"} /></td>
                  <td className={`${tdCls} text-xs text-muted`}>{formatDateTime(p.published_at || p.created_at)}</td>
                  <td className={tdCls}>
                    <Link href={`/admin/content/posts/${p.id}`} className="mr-3 text-xs font-medium underline underline-offset-2">Edit</Link>
                    {p.published ? <Link href={`/blog/${p.slug}`} target="_blank" className="mr-3 text-xs text-ink-soft underline underline-offset-2">View</Link> : null}
                    <form action={deletePost} className="inline">
                      <input type="hidden" name="id" value={p.id} />
                      <button type="submit" className="text-xs font-medium text-red-700 underline underline-offset-2">Delete</button>
                    </form>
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
