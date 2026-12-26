"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/types";
// Product is used by ProductQuickAddFromProduct.
import { effectivePrice } from "@/lib/pricing";
import { firstImage } from "@/lib/format";
import { useCart } from "./cart-provider";

type CardProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  image: string | null;
  stock: number;
  is_active: boolean;
  has_variants: boolean;
};

export function QuickAdd({ product }: { product: CardProduct }) {
  const { addItem } = useCart();
  if (!product.is_active) {
    return (
      <span className="btn btn-soft btn-sm w-full cursor-not-allowed opacity-60">Unavailable</span>
    );
  }
  if (product.stock <= 0) {
    return <span className="btn btn-soft btn-sm w-full cursor-not-allowed opacity-60">Out of stock</span>;
  }
  if (product.has_variants) {
    return (
      <Link href={`/product/${product.slug}`} className="btn btn-soft btn-sm w-full">
        Choose options
      </Link>
    );
  }
  return (
    <button
      type="button"
      className="btn btn-dark btn-sm w-full"
      onClick={() => {
        addItem(
          {
            productId: product.id,
            variantId: null,
            name: product.name,
            price: product.price,
            image: product.image,
            slug: product.slug,
            stock: product.stock,
          },
          1,
        );
      }}
    >
      <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
      Add to cart
    </button>
  );
}

export function WishlistButton({
  item,
  variant = "icon",
}: {
  item: { productId: string; name: string; price: number; image: string | null; slug: string };
  variant?: "icon" | "button";
}) {
  const { toggleWishlist, isWishlisted, ready } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const active = mounted && ready && isWishlisted(item.productId);

  if (variant === "button") {
    return (
      <button type="button" onClick={() => toggleWishlist(item)} className="btn btn-outline w-full" aria-pressed={active}>
        <Heart className={`h-4 w-4 ${active ? "fill-ember text-ember" : ""}`} strokeWidth={1.75} />
        {active ? "Saved to wishlist" : "Add to wishlist"}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => toggleWishlist(item)}
      aria-label={active ? `Remove ${item.name} from wishlist` : `Add ${item.name} to wishlist`}
      aria-pressed={active}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-sm backdrop-blur transition-colors hover:border-ink"
    >
      <Heart className={`h-4 w-4 ${active ? "fill-ember text-ember" : ""}`} strokeWidth={1.75} />
    </button>
  );
}

export function ProductQuickAddFromProduct({ product, hasVariants }: { product: Product; hasVariants: boolean }) {
  return (
    <QuickAdd
      product={{
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: effectivePrice(product),
        image: firstImage(product.images),
        stock: product.stock,
        is_active: product.is_active,
        has_variants: hasVariants,
      }}
    />
  );
}

