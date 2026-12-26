import type { Post } from "@/lib/types";

export function PostFields({ post }: { post?: Post }) {
  return (
    <>
      {post ? <input type="hidden" name="id" value={post.id} /> : null}
      <div>
        <label className="label" htmlFor="post-title">Title *</label>
        <input id="post-title" name="title" defaultValue={post?.title ?? ""} required maxLength={180} className="field" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="post-slug">Slug (optional)</label>
          <input id="post-slug" name="slug" defaultValue={post?.slug ?? ""} maxLength={100} className="field" placeholder="auto from title" />
        </div>
        <div>
          <label className="label" htmlFor="post-author">Author</label>
          <input id="post-author" name="author" defaultValue={post?.author ?? "RYZORA"} maxLength={80} className="field" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="post-cover">Cover image URL</label>
        <input id="post-cover" name="cover_url" defaultValue={post?.cover_url ?? ""} maxLength={500} className="field" placeholder="https://…" />
      </div>
      <div>
        <label className="label" htmlFor="post-excerpt">Excerpt</label>
        <textarea id="post-excerpt" name="excerpt" defaultValue={post?.excerpt ?? ""} rows={2} maxLength={300} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="post-content">Content</label>
        <textarea
          id="post-content"
          name="content"
          defaultValue={post?.content ?? ""}
          rows={14}
          maxLength={20000}
          className="field font-mono text-[13px]"
          placeholder={"<p>Write your article here.</p>\n<h2>Section heading</h2>\n<p>More text…</p>"}
        />
        <p className="mt-1 text-xs text-muted">HTML is allowed (p, h2, h3, ul, li, strong, a, table). Script tags are removed automatically.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="post-mt">Meta title</label>
          <input id="post-mt" name="meta_title" defaultValue={post?.meta_title ?? ""} maxLength={160} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="post-md">Meta description</label>
          <input id="post-md" name="meta_description" defaultValue={post?.meta_description ?? ""} maxLength={300} className="field" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="published" value="1" defaultChecked={post?.published ?? false} className="h-4 w-4 accent-black" /> Published
      </label>
    </>
  );
}
