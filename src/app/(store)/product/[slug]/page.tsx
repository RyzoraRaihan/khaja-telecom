import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Truck, RotateCcw } from "lucide-react";
import {
  getApprovedReviews,
  getProductBySlug,
  getProducts,
  getRatingSummary,
  getVariants,
  getVariantProductIds,
} from "@/lib/data/catalog";
import { getSessionUser } from "@/lib/auth";
import { effectivePrice } from "@/lib/pricing";
import { excerpt } from "@/lib/format";
import { BRAND, SITE_URL } from "@/lib/constants";
import { ProductGallery } from "@/components/store/product-gallery";
import { BuyBox, ReviewForm, ReviewsList } from "@/components/store/product-buy-box";
import { ProductCard } from "@/components/store/product-card";
import { ShareButtons } from "@/components/store/share-buttons";
import { RecentlyViewed, RecentlyViewedTracker } from "@/components/store/recently-viewed";
import { RatingStars } from "@/components/store/rating-stars";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  const title = product.meta_title || product.name;
  const description =
    product.meta_description || product.short_description || excerpt(product.description, 160) || `Buy ${product.name} at RYZORA.`;
  const image = product.images[0];
  return {
    title,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: `${SITE_URL}/product/${product.slug}`,
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
    robots: product.is_active ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [variants, reviews, rating, related, variantIds, user] = await Promise.all([
    getVariants(product.id),
    getApprovedReviews(product.id),
    getRatingSummary(product.id),
    getProducts({
      category: product.category_slug ?? undefined,
      excludeId: product.id,
      perPage: 8,
      inStock: true,
    }),
    getVariantProductIds(),
    getSessionUser(),
  ]);
  const variantSet = new Set(variantIds);
  const price = effectivePrice(product);
  const inStock = product.stock > 0 && product.is_active;
  const url = `${SITE_URL}/product/${product.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images,
    description: product.meta_description || product.short_description || excerpt(product.description, 300),
    sku: product.sku || product.id,
    brand: { "@type": "Brand", name: product.brand || BRAND.name },
    ...(rating.count > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.rating, reviewCount: rating.count } }
      : {}),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "BDT",
      price: price,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Products", item: `${SITE_URL}/products` },
      ...(product.category_name && product.category_slug
        ? [{ "@type": "ListItem", position: 3, name: product.category_name, item: `${SITE_URL}/category/${product.category_slug}` }]
        : []),
      { "@type": "ListItem", position: product.category_name ? 4 : 3, name: product.name, item: url },
    ],
  };

  const specs: { label: string; value: string }[] = [
    ...(product.brand ? [{ label: "Brand", value: product.brand }] : []),
    ...(product.sku ? [{ label: "SKU", value: product.sku }] : []),
    ...(product.category_name ? [{ label: "Category", value: product.category_name }] : []),
    ...(product.warranty ? [{ label: "Warranty", value: product.warranty }] : []),
    ...(product.weight_grams ? [{ label: "Weight", value: `${product.weight_grams} g` }] : []),
    ...variants.map((v) => ({ label: "Option", value: v.label + (v.sku ? ` (${v.sku})` : "") })),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <RecentlyViewedTracker
        product={{ id: product.id, name: product.name, slug: product.slug, price, image: product.images[0] ?? null }}
      />

      <div className="wrap py-6 sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span>/</span>
          <Link href="/products" className="hover:text-ink">Products</Link>
          {product.category_name && product.category_slug ? (
            <>
              <span>/</span>
              <Link href={`/category/${product.category_slug}`} className="hover:text-ink">{product.category_name}</Link>
            </>
          ) : null}
          <span>/</span>
          <span className="line-clamp-1 text-ink">{product.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <ProductGallery images={product.images} name={product.name} />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              {product.category_name && product.category_slug ? (
                <Link href={`/category/${product.category_slug}`} className="eyebrow hover:text-ink">{product.category_name}</Link>
              ) : null}
              {product.badge ? (
                <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-white">{product.badge}</span>
              ) : null}
              {!product.is_active ? (
                <span className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-medium">Unavailable</span>
              ) : null}
            </div>
            <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{product.name}</h1>
            {product.brand ? <p className="mt-1.5 text-sm text-muted">by {product.brand}</p> : null}

            {rating.count > 0 ? (
              <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-ink-soft hover:text-ink">
                <RatingStars rating={rating.rating} showValue />
                <span className="underline underline-offset-2">{rating.count} review{rating.count === 1 ? "" : "s"}</span>
              </a>
            ) : (
              <p className="mt-3 text-sm text-muted">No reviews yet</p>
            )}

            {product.short_description ? (
              <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{product.short_description}</p>
            ) : null}

            <div className="mt-6">
              <BuyBox
                product={product}
                variants={variants.map((v) => ({ id: v.id, label: v.label, price_delta: v.price_delta, sku: v.sku }))}
              />
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2 text-center text-[11px] text-muted sm:text-xs">
              <div className="rounded-xl border border-line bg-white px-2 py-3">
                <Truck className="mx-auto mb-1.5 h-4 w-4 text-ink" strokeWidth={1.75} /> Fast delivery
              </div>
              <div className="rounded-xl border border-line bg-white px-2 py-3">
                <ShieldCheck className="mx-auto mb-1.5 h-4 w-4 text-ink" strokeWidth={1.75} /> Genuine product
              </div>
              <div className="rounded-xl border border-line bg-white px-2 py-3">
                <RotateCcw className="mx-auto mb-1.5 h-4 w-4 text-ink" strokeWidth={1.75} /> 7-day replacement
              </div>
            </div>

            <div className="mt-6">
              <ShareButtons url={url} title={product.name} />
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.4fr_0.6fr]">
          <section>
            <h2 className="text-xl font-semibold tracking-tight">Product description</h2>
            {product.description ? (
              <div className="prose-ryzora mt-4 whitespace-pre-line">{product.description}</div>
            ) : (
              <p className="mt-4 text-sm text-muted">No detailed description has been added for this product yet.</p>
            )}
          </section>
          <section>
            <h2 className="text-xl font-semibold tracking-tight">Specifications</h2>
            {specs.length > 0 ? (
              <dl className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white text-sm">
                {specs.map((s, i) => (
                  <div key={i} className="grid grid-cols-[110px_1fr] gap-3 px-4 py-3">
                    <dt className="text-muted">{s.label}</dt>
                    <dd className="font-medium text-ink">{s.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-4 text-sm text-muted">No specifications listed.</p>
            )}
          </section>
        </div>

        <section id="reviews" className="mt-14 grid gap-8 lg:grid-cols-[1.4fr_0.6fr]">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Customer reviews</h2>
            <div className="mt-4">
              <ReviewsList reviews={reviews} rating={rating.rating} count={rating.count} />
            </div>
          </div>
          <div>
            <ReviewForm productId={product.id} signedIn={Boolean(user)} />
          </div>
        </section>

        {related.items.length > 0 ? (
          <section className="mt-16">
            <div className="mb-6 flex items-end justify-between">
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Related products</h2>
              {product.category_slug ? (
                <Link href={`/category/${product.category_slug}`} className="text-sm hover:underline underline-offset-4">View category</Link>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {related.items.slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} hasVariants={variantSet.has(p.id)} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <RecentlyViewed excludeId={product.id} />
    </>
  );
}
