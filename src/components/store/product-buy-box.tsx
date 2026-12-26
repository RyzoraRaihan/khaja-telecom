"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product, Review } from "@/lib/types";
import { discountPercent, effectivePrice } from "@/lib/pricing";
import { firstImage, formatDate, formatMoney } from "@/lib/format";
import { useCart } from "./cart-provider";
import { RatingStars } from "./rating-stars";
import { WishlistButton } from "./quick-add";
import { ActionForm } from "@/components/action-form";
import { submitReview } from "@/app/actions/public";

export function BuyBox({
  product,
  variants,
}: {
  product: Product;
  variants: { id: string; label: string; price_delta: number; sku: string | null }[];
}) {
  const { addItem } = useCart();
  const router = useRouter();
  const [variantId, setVariantId] = useState<string>(variants[0]?.id ?? "");
  const [qty, setQty] = useState(1);

  const selected = variants.find((v) => v.id === variantId) ?? null;
  const base = effectivePrice(product);
  const price = Math.max(0, base + (selected?.price_delta ?? 0));
  const off = discountPercent(product);
  const img = firstImage(product.images);
  const max = Math.max(1, Math.min(50, product.stock));
  const out = product.stock <= 0 || !product.is_active;

  const line = () => ({
    productId: product.id,
    variantId: selected?.id ?? null,
    variantLabel: selected?.label ?? null,
    name: product.name,
    price,
    image: img,
    slug: product.slug,
    stock: product.stock,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-3xl font-semibold tracking-tight text-ink">{formatMoney(price)}</span>
        {off > 0 ? (
          <>
            <span className="text-base text-muted line-through">
              {formatMoney(product.sale_price + (selected?.price_delta ?? 0))}
            </span>
            <span className="rounded-full bg-ember-soft px-2.5 py-1 text-xs font-semibold text-ember">Save {off}%</span>
          </>
        ) : null}
      </div>

      {variants.length > 0 ? (
        <div>
          <p className="label">Options</p>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                aria-pressed={variantId === v.id}
                className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                  variantId === v.id ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink"
                }`}
              >
                {v.label}
                {v.price_delta !== 0 ? (
                  <span className="ml-1.5 text-xs opacity-75">
                    {v.price_delta > 0 ? "+" : "−"}
                    {formatMoney(Math.abs(v.price_delta))}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex h-11 items-center rounded-full border border-line bg-white">
          <button
            type="button"
            className="h-11 w-11 text-lg text-ink disabled:opacity-40"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={out || qty <= 1}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="min-w-8 text-center text-sm font-medium" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            className="h-11 w-11 text-lg text-ink disabled:opacity-40"
            onClick={() => setQty((q) => Math.min(max, q + 1))}
            disabled={out || qty >= max}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        <p className={`text-sm ${out || product.stock <= 5 ? "text-ember" : "text-ink-soft"}`}>
          {out ? "Out of stock" : product.stock <= 5 ? `Only ${product.stock} left in stock` : "In stock, ready to ship"}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" className="btn btn-outline h-12" disabled={out} onClick={() => addItem(line(), qty)}>
          Add to Cart
        </button>
        <button
          type="button"
          className="btn btn-dark h-12"
          disabled={out}
          onClick={() => {
            addItem(line(), qty);
            router.push("/checkout");
          }}
        >
          Buy Now
        </button>
      </div>

      <WishlistButton
        variant="button"
        item={{ productId: product.id, name: product.name, price: base, image: img, slug: product.slug }}
      />

      <ul className="grid gap-2 rounded-2xl border border-line bg-white p-4 text-[13px] text-ink-soft sm:grid-cols-2">
        <li>✓ Cash on Delivery available</li>
        <li>✓ Free delivery on orders ৳1,000+</li>
        <li>✓ Delivery in Dhaka ৳100, outside ৳130</li>
        <li>✓ 7-day replacement on faulty items</li>
      </ul>
    </div>
  );
}

export function ReviewForm({ productId, signedIn }: { productId: string; signedIn: boolean }) {
  if (!signedIn) {
    return (
      <div className="rounded-2xl border border-line bg-white p-5 text-sm text-ink-soft">
        <a href="/login" className="link-quiet">Sign in</a> to write a review. Only registered customers can review products.
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <h3 className="text-base font-semibold">Write a review</h3>
      <p className="mt-1 text-sm text-muted">Reviews appear after moderation.</p>
      <div className="mt-4">
        <ActionForm action={submitReview} buttonLabel="Submit review" pendingText="Sending…">
          <input type="hidden" name="product_id" value={productId} />
          <div>
            <label className="label" htmlFor="rating">Rating</label>
            <select id="rating" name="rating" className="field" defaultValue="5" required>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} star{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="review-title">Title (optional)</label>
            <input id="review-title" name="title" className="field" maxLength={100} placeholder="Great value for money" />
          </div>
          <div>
            <label className="label" htmlFor="review-body">Your review</label>
            <textarea
              id="review-body"
              name="body"
              className="field"
              rows={4}
              required
              minLength={5}
              maxLength={1500}
              placeholder="Tell other customers about the product and your experience."
            />
          </div>
        </ActionForm>
      </div>
    </div>
  );
}

export function ReviewsList({ reviews, rating, count }: { reviews: Review[]; rating: number; count: number }) {
  if (reviews.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-sm text-muted">
        No customer reviews yet. Be the first to share your experience.
      </p>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <RatingStars rating={rating} size={18} showValue />
        <span className="text-sm text-muted">
          {count} verified review{count === 1 ? "" : "s"}
        </span>
      </div>
      <ul className="space-y-3">
        {reviews.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">{r.reviewer_name}</p>
                <p className="text-xs text-muted">{formatDate(r.created_at)}</p>
              </div>
              <RatingStars rating={r.rating} />
            </div>
            {r.title ? <p className="mt-3 text-sm font-semibold">{r.title}</p> : null}
            <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{r.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
