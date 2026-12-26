"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";
import { ArrowRight, ShieldCheck, Tag } from "lucide-react";
import { useCart } from "./cart-provider";
import { placeOrder } from "@/app/actions/checkout";
import type { ActionState } from "@/components/action-form";
import { deliveryCharge } from "@/lib/pricing";
import { formatMoney } from "@/lib/format";
import { DIVISIONS } from "@/lib/constants";

type Method = { code: string; name: string; account_number: string | null; account_type: string | null; instructions: string | null };
type District = { id: number; division: string; name: string };
type Upazila = { id: number; district_id: number; name: string };

const COUPON_KEY = "ryzora_coupon_v1";

export function CheckoutForm({
  methods,
  districts,
  upazilas,
  charges,
  prefill,
}: {
  methods: Method[];
  districts: District[];
  upazilas: Upazila[];
  charges: { dhaka: number; outside: number; freeThreshold: number };
  prefill: { full_name: string; phone: string; email: string };
}) {
  const { items, ready, clearCart, subtotal } = useCart();
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(placeOrder, null);

  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [method, setMethod] = useState(methods[0]?.code ?? "cod");
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");

  const divisions = useMemo(() => {
    const set = new Set<string>(DIVISIONS);
    for (const d of districts) set.add(d.division);
    return [...set];
  }, [districts]);

  const districtOptions = useMemo(
    () => districts.filter((d) => !division || d.division === division).sort((a, b) => a.name.localeCompare(b.name)),
    [districts, division],
  );
  const selectedDistrict = districtOptions.find((d) => d.name === district) ?? null;
  const upazilaOptions = useMemo(() => {
    if (!selectedDistrict) return [];
    return upazilas.filter((u) => u.district_id === selectedDistrict.id).sort((a, b) => a.name.localeCompare(b.name));
  }, [selectedDistrict, upazilas]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(COUPON_KEY);
      if (raw) setCoupon(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!ready || !coupon) return;
    let cancel = false;
    (async () => {
      try {
        const res = await fetch("/api/coupon/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: coupon.code, subtotal }),
        });
        const json = (await res.json()) as { ok: boolean; discount?: number; reason?: string };
        if (cancel) return;
        if (json.ok && json.discount !== undefined) {
          const next = { code: coupon.code, discount: json.discount };
          setCoupon(next);
          localStorage.setItem(COUPON_KEY, JSON.stringify(next));
        } else {
          setCoupon(null);
          localStorage.removeItem(COUPON_KEY);
          setCouponMsg(json.reason || "Coupon was removed.");
        }
      } catch {
        // server re-validates on submit
      }
    })();
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, subtotal]);

  useEffect(() => {
    if (state?.ok && state.redirect) {
      if (state.redirect.startsWith("http")) {
        window.location.href = state.redirect;
      } else {
        clearCart();
        router.push(state.redirect);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  if (!ready) return <div className="card h-64 animate-pulse bg-mist" aria-hidden="true" />;

  if (items.length === 0) {
    return (
      <div className="card px-6 py-14 text-center">
        <h2 className="text-xl font-semibold">Your cart is empty</h2>
        <p className="mt-2 text-sm text-muted">Add products to your cart before checkout.</p>
        <Link href="/products" className="btn btn-dark mt-6">Browse products</Link>
      </div>
    );
  }

  const discount = coupon?.discount ?? 0;
  const payableSubtotal = Math.max(0, subtotal - discount);
  const delivery = district ? deliveryCharge(payableSubtotal, district, charges) : null;
  const total = payableSubtotal + (delivery ?? 0);
  const selectedMethod = methods.find((m) => m.code === method);
  const isMfs = ["bkash", "nagad", "rocket", "upay"].includes(method);

  const payload = JSON.stringify({
    customer: { full_name: "", phone: "", email: "", division, district, upazila, address: "", note: "" },
    items: items.map((i) => ({ product_id: i.productId, variant_id: i.variantId, qty: i.qty })),
  });

  return (
    <form
      action={(formData: FormData) => {
        const fd = new FormData();
        const customer = {
          full_name: String(formData.get("full_name") ?? ""),
          phone: String(formData.get("phone") ?? ""),
          email: String(formData.get("email") ?? ""),
          division,
          district,
          upazila: upazila || String(formData.get("upazila_text") ?? ""),
          address: String(formData.get("address") ?? ""),
          note: String(formData.get("note") ?? ""),
        };
        const body = JSON.parse(payload) as { customer: unknown; items: unknown };
        body.customer = customer;
        fd.set(
          "payload",
          JSON.stringify({
            ...body,
            payment_method: method,
            coupon_code: coupon?.code ?? "",
            payment_ref: String(formData.get("payment_ref") ?? ""),
            payment_sender: String(formData.get("payment_sender") ?? ""),
          }),
        );
        return formAction(fd);
      }}
      className="grid gap-6 lg:grid-cols-[1fr_380px]"
      noValidate
    >
      <div className="space-y-5">
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">1. Contact and delivery</h2>
          <p className="mt-1 text-sm text-muted">We use these details to confirm and deliver your order.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="full_name">Full name *</label>
              <input id="full_name" name="full_name" className="field" required maxLength={80} defaultValue={prefill.full_name} autoComplete="name" />
            </div>
            <div>
              <label className="label" htmlFor="phone">Phone number *</label>
              <input id="phone" name="phone" className="field" required inputMode="tel" maxLength={20} defaultValue={prefill.phone} placeholder="01XXXXXXXXX" autoComplete="tel" />
            </div>
            <div>
              <label className="label" htmlFor="email">Email (optional)</label>
              <input id="email" name="email" type="email" className="field" maxLength={120} defaultValue={prefill.email} autoComplete="email" />
            </div>
            <div>
              <label className="label" htmlFor="division">Division *</label>
              <select
                id="division"
                className="field"
                required
                value={division}
                onChange={(e) => {
                  setDivision(e.target.value);
                  setDistrict("");
                  setUpazila("");
                }}
              >
                <option value="">Select division</option>
                {divisions.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="district">District *</label>
              <select
                id="district"
                className="field"
                required
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setUpazila("");
                }}
                disabled={!division}
              >
                <option value="">{division ? "Select district" : "Select division first"}</option>
                {districtOptions.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="upazila">Upazila / Thana *</label>
              {upazilaOptions.length > 0 ? (
                <select id="upazila" className="field" required value={upazila} onChange={(e) => setUpazila(e.target.value)}>
                  <option value="">Select upazila / thana</option>
                  {upazilaOptions.map((u) => (
                    <option key={u.id} value={u.name}>{u.name}</option>
                  ))}
                </select>
              ) : (
                <input
                  id="upazila_text"
                  name="upazila_text"
                  className="field"
                  required
                  maxLength={80}
                  value={upazila}
                  onChange={(e) => setUpazila(e.target.value)}
                  placeholder={district ? "Type your upazila / thana" : "Select district first"}
                  disabled={!district}
                />
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="address">Full delivery address *</label>
              <textarea id="address" name="address" className="field" rows={3} required maxLength={400} placeholder="House, road, area, landmark" autoComplete="street-address" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="note">Order notes (optional)</label>
              <textarea id="note" name="note" className="field" rows={2} maxLength={500} placeholder="Delivery instructions or a gift note" />
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">2. Payment method</h2>
          {methods.length === 0 ? (
            <p className="mt-3 rounded-xl bg-ember-soft px-4 py-3 text-sm text-ember">
              No payment method is enabled yet. Please contact us on WhatsApp to order.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {methods.map((m) => (
                <label
                  key={m.code}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                    method === m.code ? "border-ink bg-mist/50" : "border-line bg-white hover:border-ink/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={m.code}
                    checked={method === m.code}
                    onChange={() => setMethod(m.code)}
                    className="mt-1 h-4 w-4 accent-black"
                  />
                  <span className="flex-1">
                    <span className="block text-sm font-medium">{m.name}</span>
                    {m.instructions ? <span className="mt-0.5 block text-xs leading-relaxed text-muted">{m.instructions}</span> : null}
                    {m.account_number ? (
                      <span className="mt-1.5 inline-block rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-ink border border-line">
                        {m.account_type ? `${m.account_type}: ` : "Number: "}
                        {m.account_number}
                      </span>
                    ) : null}
                  </span>
                </label>
              ))}
            </div>
          )}
          {isMfs ? (
            <div className="mt-4 grid gap-4 rounded-xl border border-line bg-white p-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="payment_sender">Sender number (optional)</label>
                <input id="payment_sender" name="payment_sender" className="field" inputMode="tel" maxLength={20} placeholder="Number you paid from" />
              </div>
              <div>
                <label className="label" htmlFor="payment_ref">Transaction ID (TrxID) *</label>
                <input id="payment_ref" name="payment_ref" className="field" required maxLength={80} placeholder="For example 9F7A2B1C" />
              </div>
              <p className="text-xs text-muted sm:col-span-2">
                Send the total amount to the number above, then enter the transaction ID. We verify the payment before shipping.
              </p>
            </div>
          ) : null}
          {method === "sslcommerz" ? (
            <p className="mt-4 rounded-xl bg-mist px-4 py-3 text-xs text-ink-soft">
              You will be redirected to SSLCommerz secure checkout to pay by card, mobile banking or internet banking.
            </p>
          ) : null}
        </section>
      </div>

      <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-semibold">Your order</h2>
        <ul className="max-h-64 space-y-3 overflow-y-auto pr-1">
          {items.map((it) => (
            <li key={`${it.productId}:${it.variantId ?? ""}`} className="flex gap-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-mist">
                {it.image ? <Image src={it.image} alt={it.name} fill sizes="56px" className="object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[13px] font-medium leading-snug">{it.name}</p>
                <p className="text-xs text-muted">
                  {it.variantLabel ? `${it.variantLabel} · ` : ""}Qty {it.qty}
                </p>
              </div>
              <p className="text-sm font-medium">{formatMoney(it.price * it.qty)}</p>
            </li>
          ))}
        </ul>

        {coupon ? (
          <div className="flex items-center justify-between rounded-xl bg-ember-soft px-3.5 py-2 text-sm text-ember">
            <span className="inline-flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5" /> {coupon.code}
            </span>
            <span>−{formatMoney(discount)}</span>
          </div>
        ) : null}
        {couponMsg ? <p className="text-xs text-ember">{couponMsg}</p> : null}

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
          {discount > 0 ? <div className="flex justify-between text-ember"><dt>Discount</dt><dd>−{formatMoney(discount)}</dd></div> : null}
          <div className="flex justify-between">
            <dt className="text-muted">Delivery</dt>
            <dd>{delivery === null ? <span className="text-xs text-muted">Select district</span> : delivery === 0 ? "Free" : formatMoney(delivery)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatMoney(total)}</dd>
          </div>
        </dl>
        <p className="text-[11px] leading-relaxed text-muted">
          Free delivery on orders of {formatMoney(charges.freeThreshold)}+. Dhaka {formatMoney(charges.dhaka)}, outside Dhaka {formatMoney(charges.outside)}.
          Final prices and delivery charge are confirmed by our server when you place the order.
        </p>

        {state && !state.ok ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {state.message}
          </p>
        ) : null}

        <button type="submit" className="btn btn-dark h-12 w-full" disabled={pending || methods.length === 0}>
          {pending ? "Placing order…" : "Place order"} <ArrowRight className="h-4 w-4" />
        </button>
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
          <ShieldCheck className="h-3.5 w-3.5" /> Your data is used only to process this order.
        </p>
      </aside>
    </form>
  );
}
