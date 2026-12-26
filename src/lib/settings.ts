import { cache } from "react";
import { BRAND, DELIVERY_DEFAULTS } from "./constants";
import { createPublicClient, isSupabaseConfigured } from "./supabase/server";
import type { StoreSettings } from "./types";

export const DEFAULT_SETTINGS: StoreSettings = {
  store_name: BRAND.name,
  store_tagline: BRAND.tagline,
  store_phone: BRAND.phone,
  store_whatsapp: BRAND.phoneIntl,
  store_email: BRAND.email,
  store_address: BRAND.address,
  invoice_prefix: "RYZ-",
  delivery_dhaka_charge: DELIVERY_DEFAULTS.dhaka,
  delivery_outside_charge: DELIVERY_DEFAULTS.outside,
  delivery_free_threshold: DELIVERY_DEFAULTS.freeThreshold,
  meta_title: "RYZORA · Smart Choice | Make every choice a better one.",
  meta_description:
    "RYZORA is a Bangladesh-based online store for smart everyday products. Cash on Delivery, fast nationwide shipping and genuine after-sales support.",
  announcement_text: "Free delivery on orders of ৳1,000 or more · Cash on Delivery available · Call 01886-996632",
  flash_sale_ends_at: "",
};

const NUMERIC_KEYS = ["delivery_dhaka_charge", "delivery_outside_charge", "delivery_free_threshold"] as const;

/** Reads key/value settings from the existing ryzora_settings table. Cached per request. */
export const getSettings = cache(async (): Promise<StoreSettings> => {
  const settings: StoreSettings = { ...DEFAULT_SETTINGS };
  if (!isSupabaseConfigured()) return settings;
  try {
    const sb = createPublicClient();
    const { data } = await sb.from("ryzora_settings").select("key,value");
    for (const row of data ?? []) {
      if (!row?.key) continue;
      // Keep legacy keys too, but do not let them override storefront-only keys with empty values.
      if (row.key in settings) {
        const value = typeof row.value === "string" ? row.value : row.value == null ? "" : String(row.value);
        if (value !== "" || !(row.key in DEFAULT_SETTINGS)) settings[row.key] = value;
      }
    }
  } catch (error) {
    console.error("getSettings failed", error);
  }
  for (const key of NUMERIC_KEYS) {
    const n = Number(settings[key]);
    settings[key] = Number.isFinite(n) && n >= 0 ? n : DEFAULT_SETTINGS[key];
  }
  return settings;
});

export function deliveryChargesFrom(settings: StoreSettings) {
  return {
    dhaka: Number(settings.delivery_dhaka_charge),
    outside: Number(settings.delivery_outside_charge),
    freeThreshold: Number(settings.delivery_free_threshold),
  };
}
