import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPublishedPosts } from "@/lib/data/catalog";
import { excerpt, formatDate } from "@/lib/format";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Articles",
  description: "Buying guides, product tips and news from RYZORA.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const posts = await getPublishedPosts(30);
  return (
    <div className="wrap py-10">
      <p className="eyebrow">RYZORA journal</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Articles</h1>
      <p className="mt-3 max-w-2xl text-sm text-ink-soft">Buying guides, care tips and updates from our team.</p>

      {posts.length === 0 ? (
        <div className="card mt-8 px-6 py-14 text-center">
          <h2 className="text-lg font-semibold">No articles yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Published articles appear here. Add and publish posts from the admin panel under Content.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <article key={p.id} className="card flex flex-col overflow-hidden">
              <Link href={`/blog/${p.slug}`} className="relative block aspect-[16/9] bg-mist">
                {p.cover_url ? (
                  <Image src={p.cover_url} alt={p.title} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
                ) : (
                  <Image src="/brand/ryzora-logo.svg" alt="RYZORA" width={140} height={35} className="absolute inset-0 m-auto h-auto w-1/3 opacity-60" />
                )}
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs text-muted">{formatDate(p.published_at || p.created_at)}</p>
                <h2 className="mt-1.5 text-lg font-semibold leading-snug">
                  <Link href={`/blog/${p.slug}`} className="hover:underline hover:underline-offset-2">{p.title}</Link>
                </h2>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">{p.excerpt || excerpt(p.content, 140)}</p>
                <Link href={`/blog/${p.slug}`} className="mt-4 text-sm font-medium hover:underline underline-offset-4">Read article →</Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
