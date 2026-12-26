import { DELIVERY_DEFAULTS } from "./constants";
import type { Coupon, Product } from "./types";

/** Effective selling price in BDT. Offer price applies only when it is lower than the regular price. */
export function effectivePrice(product: Pick<Product, "sale_price" | "offer_price">): number {
  const regular = Number(product.sale_price ?? 0);
  const offer = Number(product.offer_price ?? 0);
  return offer > 0 && offer < regular ? offer : regular;
}

export function discountPercent(product: Pick<Product, "sale_price" | "offer_price">): number {
  const regular = Number(product.sale_price ?? 0);
  const price = effectivePrice(product);
  if (regular <= 0 || price >= regular) return 0;
  return Math.round(((regular - price) / regular) * 100);
}

export function productPriceWithVariant(
  product: Pick<Product, "sale_price" | "offer_price">,
  delta = 0,
): number {
  return Math.max(0, effectivePrice(product) + Number(delta || 0));
}

/**
 * Delivery charge preview. The order RPC recomputes this on the server;
 * this helper is only for showing the estimate in the cart and checkout.
 */
export function deliveryCharge(
  payableSubtotal: number,
  district: string,
  charges: { dhaka: number; outside: number; freeThreshold: number } = {
    dhaka: DELIVERY_DEFAULTS.dhaka,
    outside: DELIVERY_DEFAULTS.outside,
    freeThreshold: DELIVERY_DEFAULTS.freeThreshold,
  },
): number {
  if (payableSubtotal >= charges.freeThreshold) return 0;
  if (district.trim().toLowerCase() === "dhaka") return charges.dhaka;
  return charges.outside;
}

export type CouponCheck =
  | { ok: true; discount: number }
  | { ok: false; reason: string };

/** Mirrors the coupon rules in the ryzora_place_order RPC. */
export function evaluateCoupon(coupon: Coupon | null, subtotal: number): CouponCheck {
  if (!coupon) return { ok: false, reason: "Coupon not found." };
  if (!coupon.active) return { ok: false, reason: "This coupon is not active." };
  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now)
    return { ok: false, reason: "This coupon is not active yet." };
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now)
    return { ok: false, reason: "This coupon has expired." };
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit)
    return { ok: false, reason: "This coupon has reached its usage limit." };
  if (subtotal < Number(coupon.min_order ?? 0))
    return { ok: false, reason: `Minimum order for this coupon is ${coupon.min_order}.` };

  let discount =
    coupon.type === "percent" ? Math.round(subtotal * Number(coupon.value) * 100) / 10000 : Number(coupon.value);
  if (coupon.type === "percent" && coupon.max_discount && coupon.max_discount > 0) {
    discount = Math.min(discount, Number(coupon.max_discount));
  }
  discount = Math.max(0, Math.min(discount, subtotal));
  return { ok: true, discount: Math.round(discount * 100) / 100 };
}
