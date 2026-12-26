import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostBySlug, getPublishedPosts } from "@/lib/data/catalog";
import { excerpt, formatDate } from "@/lib/format";
import { renderParagraphs } from "@/lib/content/pages";
import { SITE_URL } from "@/lib/constants";

export const revalidate = 120;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Article not found" };
  const title = post.meta_title || post.title;
  const description = post.meta_description || post.excerpt || excerpt(post.content, 160);
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `${SITE_URL}/blog/${post.slug}`,
      images: post.cover_url ? [{ url: post.cover_url, alt: post.title }] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  const more = (await getPublishedPosts(4)).filter((p) => p.slug !== post.slug).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    datePublished: post.published_at || post.created_at,
    author: { "@type": "Organization", name: post.author || "RYZORA" },
    image: post.cover_url ? [post.cover_url] : undefined,
    mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
  };

  return (
    <article className="wrap max-w-3xl py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-muted">
        <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span>
        <Link href="/blog" className="hover:text-ink">Articles</Link> <span className="mx-1.5">/</span>
        <span className="text-ink">{post.title}</span>
      </nav>
      <p className="eyebrow">{post.author || "RYZORA"} · {formatDate(post.published_at || post.created_at)}</p>
      <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{post.title}</h1>
      {post.excerpt ? <p className="mt-4 text-lg leading-relaxed text-ink-soft">{post.excerpt}</p> : null}
      {post.cover_url ? (
        <div className="relative mt-7 aspect-[16/9] overflow-hidden rounded-2xl border border-line bg-mist">
          <Image src={post.cover_url} alt={post.title} fill priority sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
        </div>
      ) : null}
      <div className="prose-ryzora mt-8" dangerouslySetInnerHTML={{ __html: renderParagraphs(post.content || "") }} />

      {more.length > 0 ? (
        <aside className="mt-14 border-t border-line pt-8">
          <h2 className="text-lg font-semibold">More articles</h2>
          <ul className="mt-4 space-y-3">
            {more.map((p) => (
              <li key={p.id}>
                <Link href={`/blog/${p.slug}`} className="font-medium hover:underline underline-offset-4">{p.title}</Link>
                <p className="text-sm text-muted">{excerpt(p.excerpt || p.content, 110)}</p>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </article>
  );
}
