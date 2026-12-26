import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogListing, type CatalogParams } from "@/components/store/catalog-listing";
import { getCategories } from "@/lib/data/catalog";
import { SITE_URL } from "@/lib/constants";

export const revalidate = 120;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) return { title: "Category not found" };
  const title = `${cat.name}${` | RYZORA`}`;
  const description = cat.description || `Shop ${cat.name} at RYZORA. Smart choices, fair prices and delivery across Bangladesh.`;
  return {
    title,
    description,
    alternates: { canonical: `/category/${cat.slug}` },
    openGraph: { title, description, url: `${SITE_URL}/category/${cat.slug}`, images: cat.image_url ? [cat.image_url] : undefined },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogParams>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) notFound();

  return (
    <div className="wrap py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted">
        <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span>
        <Link href="/products" className="hover:text-ink">Products</Link> <span className="mx-1.5">/</span>
        <span className="text-ink">{cat.name}</span>
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{cat.name}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        {cat.description || `Explore our ${cat.name} collection. Genuine products, honest prices and fast delivery.`}
      </p>
      <div className="mt-8">
        <CatalogListing basePath={`/category/${cat.slug}`} params={sp} lockedCategory={{ id: cat.id, slug: cat.slug, name: cat.name }} />
      </div>
    </div>
  );
}
