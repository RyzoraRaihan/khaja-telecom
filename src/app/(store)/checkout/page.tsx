import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutForm } from "@/components/store/checkout-form";
import { getDeliveryLocations, getPaymentMethods } from "@/lib/data/catalog";
import { getSessionUser } from "@/lib/auth";
import { getSettings, deliveryChargesFrom } from "@/lib/settings";
import { sslcommerzEnabled } from "@/lib/sslcommerz";
import { hasServiceRole } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Secure checkout at RYZORA. Cash on Delivery, bKash, Nagad and more.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [settings, methods, locations, user] = await Promise.all([
    getSettings(),
    getPaymentMethods(),
    getDeliveryLocations(),
    getSessionUser(),
  ]);

  const enabledMethods = methods
    .filter((m) => m.enabled && m.code !== "sslcommerz" ? true : m.enabled && sslcommerzEnabled())
    .map((m) => ({ code: m.code, name: m.name, account_number: m.account_number, account_type: m.account_type, instructions: m.instructions }));

  const fallbackCod =
    enabledMethods.length === 0
      ? [{ code: "cod", name: "Cash on Delivery", account_number: null, account_type: null, instructions: "Pay in cash when your order arrives." }]
      : enabledMethods;

  const prefill = {
    full_name: (user?.user_metadata?.full_name as string | undefined) ?? "",
    phone: (user?.user_metadata?.phone as string | undefined) ?? "",
    email: user?.email ?? "",
  };

  return (
    <div className="wrap py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Checkout</h1>
          <p className="mt-2 text-sm text-ink-soft">Delivery details, then payment. It takes less than a minute.</p>
        </div>
        <Link href="/cart" className="text-sm link-quiet">Back to cart</Link>
      </div>

      {!hasServiceRole() ? (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Checkout is not active yet because the server key is missing. Add <code>SUPABASE_SERVICE_ROLE_KEY</code> to the
          environment and run the migration before taking real orders.
        </div>
      ) : null}

      <div className="mt-8">
        <CheckoutForm
          methods={fallbackCod}
          districts={locations.districts.map((d) => ({ id: d.id, division: d.division, name: d.name }))}
          upazilas={locations.upazilas}
          charges={deliveryChargesFrom(settings)}
          prefill={prefill}
        />
      </div>
    </div>
  );
}
