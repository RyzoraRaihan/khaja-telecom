import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import {
  getBanners,
  getBestSellerIds,
  getCategories,
  getLatestReviews,
  getProducts,
  getProductsByIds,
  getVariantProductIds,
} from "@/lib/data/catalog";
import { getSettings } from "@/lib/settings";
import { BRAND } from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/format";
import { HeroSlider } from "@/components/store/hero-slider";
import { ProductCard } from "@/components/store/product-card";
import { Countdown } from "@/components/store/countdown";
import { RecentlyViewed } from "@/components/store/recently-viewed";
import { NewsletterForm } from "@/components/store/forms";
import { RatingStars } from "@/components/store/rating-stars";
import { SetupNotice } from "@/components/store/setup-notice";

export const revalidate = 60;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

function SectionHead({
  eyebrow,
  title,
  href,
  linkLabel = "View all",
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      </div>
      {href ? (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-ink hover:underline hover:underline-offset-4">
          {linkLabel} <ArrowRight className="h-4 w-4" />
        </Link>
      ) : null}
    </div>
  );
}

function Grid({ products, variantIds, priority }: { products: Awaited<ReturnType<typeof getProducts>>["items"]; variantIds: Set<string>; priority?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} hasVariants={variantIds.has(p.id)} priority={priority && i < 4} />
      ))}
    </div>
  );
}

export default async function HomePage() {
  const [settings, hero, promos, categories, newest, offers, featured, bestIds, reviews, variantIds] = await Promise.all([
    getSettings(),
    getBanners("hero"),
    getBanners("promo"),
    getCategories(),
    getProducts({ sort: "newest", perPage: 8 }),
    getProducts({ onSale: true, sort: "newest", perPage: 8 }),
    getProducts({ featured: true, sort: "newest", perPage: 8 }),
    getBestSellerIds(8),
    getLatestReviews(6),
    getVariantProductIds(),
  ]);
  const [bestSellerProducts, recommended] = await Promise.all([
    bestIds.length ? getProductsByIds(bestIds) : Promise.resolve([]),
    featured.items.length > 0 ? Promise.resolve(featured) : getProducts({ sort: "newest", perPage: 8, page: 2 }),
  ]);
  const variantSet = new Set(variantIds);

  return (
    <>
      <SetupNotice />
      <HeroSlider
        slides={hero.map((b) => ({
          id: b.id,
          eyebrow: b.eyebrow,
          title: b.title,
          subtitle: b.subtitle,
          image_url: b.image_url,
          link_url: b.link_url,
          cta_label: b.cta_label,
        }))}
      />

      {/* Featured categories */}
      {categories.length > 0 ? (
        <section className="wrap pt-14">
          <SectionHead eyebrow="Shop by category" title="Featured categories" href="/products" linkLabel="All products" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.slice(0, 12).map((c) => (
              <Link
                key={c.id}
                href={`/category/${c.slug}`}
                className="group flex flex-col items-center rounded-2xl border border-line bg-white p-5 text-center transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-mist text-2xl">
                  {c.image_url ? (
                    <Image src={c.image_url} alt={c.name} fill sizes="64px" className="object-cover" />
                  ) : (
                    <span aria-hidden="true">{c.icon || c.name.slice(0, 1).toUpperCase()}</span>
                  )}
                </span>
                <span className="mt-3 text-sm font-medium leading-snug">{c.name}</span>
                <span className="mt-1 text-xs text-muted opacity-0 transition-opacity group-hover:opacity-100">Shop now →</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Flash sale */}
      {offers.items.length > 0 ? (
        <section className="mt-16 bg-ink py-12 text-white">
          <div className="wrap">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
                  <Sparkles className="h-3.5 w-3.5" /> Limited time
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Flash Sale</h2>
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end">
                <Countdown endsAt={settings.flash_sale_ends_at || null} />
                <Link href="/products?onSale=1" className="text-sm text-white/75 hover:text-white">
                  See all offers →
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {offers.items.slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} hasVariants={variantSet.has(p.id)} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Just arrived */}
      {newest.items.length > 0 ? (
        <section className="wrap pt-14">
          <SectionHead eyebrow="Fresh in store" title="Just Arrived" href="/products?sort=newest" />
          <Grid products={newest.items} variantIds={variantSet} priority />
        </section>
      ) : null}

      {/* Best sellers */}
      {bestSellerProducts.length > 0 ? (
        <section className="wrap pt-14">
          <SectionHead eyebrow="Customer favourites" title="Best Sellers" href="/products" />
          <Grid products={bestSellerProducts} variantIds={variantSet} />
        </section>
      ) : null}

      {/* Featured products */}
      {featured.items.length > 0 ? (
        <section className="wrap pt-14">
          <SectionHead eyebrow="Handpicked" title="Featured Products" href="/products" />
          <Grid products={featured.items} variantIds={variantSet} />
        </section>
      ) : null}

      {/* Promo banners */}
      {promos.length > 0 ? (
        <section className="wrap mt-14">
          <div className="grid gap-4 md:grid-cols-2">
            {promos.slice(0, 4).map((b) => (
              <div key={b.id} className="relative overflow-hidden rounded-3xl border border-line bg-white">
                <div className="grid min-h-[180px] grid-cols-1 sm:grid-cols-[1.2fr_1fr]">
                  <div className="flex flex-col justify-center p-6">
                    {b.eyebrow ? <p className="eyebrow">{b.eyebrow}</p> : null}
                    <p className="mt-2 text-xl font-semibold leading-tight sm:text-2xl">{b.title}</p>
                    {b.subtitle ? <p className="mt-2 text-sm text-ink-soft">{b.subtitle}</p> : null}
                    {b.link_url ? (
                      <Link href={b.link_url} className="btn btn-dark btn-sm mt-4 w-fit">
                        {b.cta_label || "Shop now"} <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : null}
                  </div>
                  <div className="relative min-h-[150px] bg-mist">
                    {b.image_url ? (
                      <Image src={b.image_url} alt={b.title || "RYZORA offer"} fill sizes="(max-width: 768px) 100vw, 25vw" className="object-cover" />
                    ) : (
                      <Image src="/brand/ryzora-logo.svg" alt="RYZORA" width={180} height={45} className="absolute inset-0 m-auto h-auto w-1/2 opacity-70" />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Special offers */}
      {offers.items.length > 0 ? (
        <section className="wrap pt-14">
          <SectionHead eyebrow="Special offers" title="Save more today" href="/products?onSale=1" />
          <Grid products={offers.items} variantIds={variantSet} />
        </section>
      ) : null}

      {/* Recommended */}
      {recommended.items.length > 0 ? (
        <section className="wrap pt-14">
          <SectionHead eyebrow="Picked for you" title="Recommended Products" href="/products" />
          <Grid products={recommended.items.slice(0, 8)} variantIds={variantSet} />
        </section>
      ) : null}

      {/* Empty state for a fresh store */}
      {newest.items.length === 0 && categories.length === 0 ? (
        <section className="wrap py-16">
          <div className="card px-6 py-14 text-center">
            <h2 className="text-2xl font-semibold">Welcome to RYZORA</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">
              Products, categories and offers appear here automatically from your existing RYZORA catalogue. Add products
              in the admin panel, or connect the database shown in the setup note above.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/admin" className="btn btn-dark">Open admin panel</Link>
              <Link href="/track" className="btn btn-outline">Track an order</Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* Customer reviews */}
      {reviews.length > 0 ? (
        <section className="wrap pt-14">
          <SectionHead eyebrow="Verified buyers" title="Customer reviews" href="/products" linkLabel="Shop products" />
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.slice(0, 6).map((r) => (
              <figure key={r.id} className="card flex h-full flex-col p-5">
                <RatingStars rating={r.rating} />
                {r.title ? <p className="mt-3 text-sm font-semibold">{r.title}</p> : null}
                <blockquote className="mt-1.5 line-clamp-4 flex-1 text-sm leading-relaxed text-ink-soft">{r.body}</blockquote>
                <figcaption className="mt-4 text-xs text-muted">
                  {r.reviewer_name} · {formatDate(r.created_at)}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* Brand introduction */}
      <section className="wrap pt-16">
        <div className="grid items-center gap-8 rounded-3xl border border-line bg-white p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="eyebrow">About RYZORA</p>
            <h2 className="mt-3 text-2xl font-semibold leading-tight sm:text-3xl">
              Smart Choice. <span className="text-ink-soft">Better Life.</span>
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">
              RYZORA helps people in Bangladesh choose products that are genuinely useful, fairly priced and built to
              last. Every item in our catalogue is selected with one question in mind: will this make daily life simpler?
            </p>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft">
              From our base in Chattogram we deliver nationwide, with Cash on Delivery and friendly support on WhatsApp
              and phone.
            </p>
            <div className="mt-6 grid max-w-md grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-mist px-3 py-4">
                <p className="text-lg font-semibold">৳{settings.delivery_free_threshold}+</p>
                <p className="mt-0.5 text-xs text-muted">Free delivery from</p>
              </div>
              <div className="rounded-2xl bg-mist px-3 py-4">
                <p className="text-lg font-semibold">64</p>
                <p className="mt-0.5 text-xs text-muted">Districts served</p>
              </div>
              <div className="rounded-2xl bg-mist px-3 py-4">
                <p className="text-lg font-semibold">7 days</p>
                <p className="mt-0.5 text-xs text-muted">Faulty item replacement</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/about" className="btn btn-dark">Learn more about us</Link>
              <a href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-outline">Chat on WhatsApp</a>
            </div>
          </div>
          <div className="relative min-h-[260px] overflow-hidden rounded-2xl bg-mist">
            <Image src="/brand/ryzora-logo.svg" alt="RYZORA logo" width={420} height={105} className="absolute inset-0 m-auto h-auto w-[70%] max-w-sm" />
            <p className="absolute inset-x-0 bottom-6 text-center text-sm text-muted">{BRAND.identity}</p>
          </div>
        </div>
      </section>

      <RecentlyViewed />

      {/* Newsletter */}
      <section className="wrap pt-16">
        <div className="overflow-hidden rounded-3xl bg-ink px-6 py-10 text-white sm:px-10">
          <div className="grid items-center gap-6 md:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">Newsletter</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">New arrivals and private offers</h2>
              <p className="mt-2 max-w-md text-sm text-white/70">
                Join the RYZORA list. Leave your email and we will send only useful updates and real discounts.
              </p>
            </div>
            <div className="[&_.field]:border-white/20 [&_.field]:bg-white/10 [&_.field]:text-white [&_.field::placeholder]:text-white/50 [&_.btn-dark]:bg-white [&_.btn-dark]:text-ink">
              <NewsletterForm />
              <p className="mt-2 text-xs text-white/50">No spam. Unsubscribe anytime.</p>
            </div>
          </div>
        </div>
      </section>

      <p className="wrap mt-8 text-center text-xs text-muted">
        Prices shown in BDT. Delivery charges: Dhaka {formatMoney(Number(settings.delivery_dhaka_charge))}, outside Dhaka{" "}
        {formatMoney(Number(settings.delivery_outside_charge))}. Free on orders of {formatMoney(Number(settings.delivery_free_threshold))}+.
      </p>
    </>
  );
}
