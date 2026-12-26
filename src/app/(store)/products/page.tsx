import type { Metadata } from "next";
import { CatalogListing, type CatalogParams } from "@/components/store/catalog-listing";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "All Products",
  description: `Browse all products at ${BRAND.name}. Smart choices at fair prices with Cash on Delivery across Bangladesh.`,
  alternates: { canonical: "/products" },
};

export default async function ProductsPage({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  const params = await searchParams;
  const q = Array.isArray(params.q) ? params.q[0] : params.q;
  return (
    <div className="wrap py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-muted">
        <a href="/" className="hover:text-ink">Home</a> <span className="mx-1.5">/</span> <span className="text-ink">Products</span>
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{q ? `Search: ${q}` : "All Products"}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Filter by category, brand, price and stock. Every product is checked before dispatch.
      </p>
      <div className="mt-8">
        <CatalogListing basePath="/products" params={params} />
      </div>
    </div>
  );
}
