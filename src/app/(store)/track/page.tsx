import type { Metadata } from "next";
import Link from "next/link";
import { TrackForm } from "@/components/store/forms";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Track Order",
  description: "Track your RYZORA order securely with your order number and phone number.",
  alternates: { canonical: "/track" },
};

export default function TrackPage() {
  return (
    <div className="wrap max-w-3xl py-8 sm:py-12">
      <p className="eyebrow">Order tracking</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Track your order</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
        Enter your order number and the phone number you used at checkout. For your security we need both, and we never
        show your full address, email or payment details here.
      </p>
      <div className="mt-8">
        <TrackForm />
      </div>
      <div className="mt-10 rounded-2xl border border-line bg-white p-5 text-sm text-ink-soft">
        <p className="font-medium text-ink">Need help with an order?</p>
        <p className="mt-1">
          Call <a className="link-quiet" href={`tel:${BRAND.phone}`}>{BRAND.phone}</a> or{" "}
          <a className="link-quiet" href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer">message us on WhatsApp</a>. You can also{" "}
          <Link className="link-quiet" href="/contact">send us a message</Link>.
        </p>
      </div>
    </div>
  );
}
