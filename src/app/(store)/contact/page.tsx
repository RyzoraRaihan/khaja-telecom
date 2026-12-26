import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Facebook, MapPin, MessageCircle, Phone } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { ContactForm } from "@/components/store/forms";
import { getPageOverride } from "@/lib/data/catalog";
import { renderParagraphs } from "@/lib/content/pages";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Call, WhatsApp or message RYZORA. Phone 01886-996632. Baro Quater, Mugoltoli Bazar Lane, Agrabad, Chattogram.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const override = await getPageOverride("contact");
  return (
    <div className="wrap py-10">
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-muted">
        <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span> <span className="text-ink">Contact Us</span>
      </nav>
      <p className="eyebrow">We are here to help</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Contact Us</h1>
      <p className="mt-3 max-w-2xl text-sm text-ink-soft">
        Questions about a product, an order or a payment? Call or WhatsApp us, or send a message and we will reply during
        business hours.
      </p>

      {override?.content ? (
        <div className="prose-ryzora mt-6" dangerouslySetInnerHTML={{ __html: renderParagraphs(override.content) }} />
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-3">
          <a href={`tel:${BRAND.phone}`} className="card flex items-start gap-4 p-5 transition-shadow hover:shadow-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist">
              <Phone className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block text-sm font-semibold">Call us</span>
              <span className="mt-0.5 block text-sm text-ink-soft">{BRAND.phone}</span>
            </span>
          </a>
          <a href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer" className="card flex items-start gap-4 p-5 transition-shadow hover:shadow-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist">
              <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block text-sm font-semibold">WhatsApp support</span>
              <span className="mt-0.5 block text-sm text-ink-soft">wa.me/8801886996632</span>
            </span>
          </a>
          <a href={BRAND.facebook} target="_blank" rel="noopener noreferrer" className="card flex items-start gap-4 p-5 transition-shadow hover:shadow-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist">
              <Facebook className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block text-sm font-semibold">Facebook</span>
              <span className="mt-0.5 block text-sm text-ink-soft">facebook.com/ryzorabd</span>
            </span>
          </a>
          <div className="card flex items-start gap-4 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist">
              <MapPin className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block text-sm font-semibold">Store address</span>
              <span className="mt-0.5 block text-sm text-ink-soft">{BRAND.address}</span>
            </span>
          </div>
          <div className="card flex items-start gap-4 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mist">
              <Clock className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="block text-sm font-semibold">Support hours</span>
              <span className="mt-0.5 block text-sm text-ink-soft">Saturday to Thursday, 10:00 AM – 9:00 PM</span>
            </span>
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Send a message</h2>
          <p className="mt-1 text-sm text-muted">We usually reply within one business day.</p>
          <div className="mt-5">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
