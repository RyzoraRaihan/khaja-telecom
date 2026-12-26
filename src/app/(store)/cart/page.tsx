import type { Metadata } from "next";
import { CartView } from "@/components/store/cart-view";

export const metadata: Metadata = {
  title: "Shopping Cart",
  description: "Review the items in your RYZORA shopping cart before checkout.",
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return (
    <div className="wrap py-8 sm:py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Shopping cart</h1>
      <p className="mt-2 text-sm text-ink-soft">Check your items and quantities before you continue to checkout.</p>
      <div className="mt-8">
        <CartView />
      </div>
    </div>
  );
}
