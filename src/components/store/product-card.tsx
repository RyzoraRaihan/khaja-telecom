import Image from "next/image";
import Link from "next/link";
import { discountPercent, effectivePrice } from "@/lib/pricing";
import { firstImage, formatMoney } from "@/lib/format";
import type { Product } from "@/lib/types";
import { QuickAdd, WishlistButton } from "./quick-add";
import { RatingStars } from "./rating-stars";

export function ProductCard({
  product,
  hasVariants = false,
  rating,
  reviewCount,
  priority = false,
}: {
  product: Product;
  hasVariants?: boolean;
  rating?: number;
  reviewCount?: number;
  priority?: boolean;
}) {
  const price = effectivePrice(product);
  const off = discountPercent(product);
  const img = firstImage(product.images);
  const out = product.stock <= 0;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow duration-200 hover:shadow-[0_10px_30px_rgba(17,17,17,0.07)]">
      <div className="relative block aspect-square overflow-hidden bg-mist">
        <Link href={`/product/${product.slug}`} aria-label={product.name} className="absolute inset-0">
          {img ? (
            <Image
              src={img}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              priority={priority}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-3xl font-semibold text-line">
              {product.name.slice(0, 1).toUpperCase()}
            </span>
          )}
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {off > 0 ? (
            <span className="rounded-full bg-ember px-2.5 py-1 text-[11px] font-semibold leading-none text-white">
              -{off}%
            </span>
          ) : null}
          {product.badge ? (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium leading-none text-white">
              {product.badge}
            </span>
          ) : null}
          {out ? (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium leading-none text-ink">
              Out of stock
            </span>
          ) : null}
        </div>
        <div className="absolute right-3 top-3">
          <WishlistButton
            item={{ productId: product.id, name: product.name, price, image: img, slug: product.slug }}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        {product.brand ? <p className="mb-1 text-[11px] uppercase tracking-[0.12em] text-muted">{product.brand}</p> : null}
        <h3 className="line-clamp-2 text-[13.5px] font-medium leading-snug text-ink sm:text-sm">
          <Link href={`/product/${product.slug}`} className="hover:underline hover:underline-offset-2">
            {product.name}
          </Link>
        </h3>
        {rating && rating > 0 ? (
          <div className="mt-1.5 flex items-center gap-1.5">
            <RatingStars rating={rating} size={12} />
            <span className="text-[11px] text-muted">({reviewCount ?? 0})</span>
          </div>
        ) : null}
        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[15px] font-semibold text-ink">{formatMoney(price)}</span>
          {off > 0 ? <span className="text-xs text-muted line-through">{formatMoney(product.sale_price)}</span> : null}
        </div>
        <div className="mt-3 flex-1" />
        <QuickAdd
          product={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            price,
            image: img,
            stock: product.stock,
            is_active: product.is_active,
            has_variants: hasVariants,
          }}
        />
      </div>
    </article>
  );
}
