import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPageOverride } from "@/lib/data/catalog";
import { BUILT_IN_PAGES, renderParagraphs } from "@/lib/content/pages";

export async function staticPageMetadata(slug: string): Promise<Metadata> {
  const page = BUILT_IN_PAGES[slug];
  if (!page) return { title: "Page not found" };
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: `/${slug}` },
    openGraph: { title: `${page.title} | RYZORA`, description: page.description, url: `/${slug}` },
  };
}

export async function StaticPageView({ slug }: { slug: string }) {
  const builtin = BUILT_IN_PAGES[slug];
  if (!builtin) notFound();
  const override = await getPageOverride(slug);
  const title = override?.title || builtin.title;
  const html = renderParagraphs(override?.content || builtin.html);

  return (
    <div className="wrap max-w-3xl py-10">
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-muted">
        <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span> <span className="text-ink">{title}</span>
      </nav>
      <p className="eyebrow">RYZORA</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <div className="prose-ryzora mt-8" dangerouslySetInnerHTML={{ __html: html }} />
      <div className="mt-10 rounded-2xl border border-line bg-white p-5 text-sm text-ink-soft">
        <p className="font-medium text-ink">Still need help?</p>
        <p className="mt-1">
          Visit our <Link href="/contact" className="link-quiet">Contact page</Link>, call 01886-996632 or{" "}
          <a className="link-quiet" href="https://wa.me/8801886996632" target="_blank" rel="noopener noreferrer">message us on WhatsApp</a>.
        </p>
      </div>
    </div>
  );
}
