import { BRAND } from "./constants";

export function formatMoney(amount: number | string | null | undefined): string {
  const n = Number(amount ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  const hasDecimals = Math.abs(safe % 1) > 0.001;
  return `${BRAND.currency}${safe.toLocaleString("en-US", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(n: number | null | undefined): string {
  return Number(n ?? 0).toLocaleString("en-US");
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function maskPhone(phone: string | null | undefined): string {
  const p = (phone ?? "").trim();
  if (p.length < 5) return "•••";
  return p.slice(0, 3) + "•".repeat(Math.max(0, p.length - 5)) + p.slice(-2);
}

export function maskEmail(email: string | null | undefined): string {
  if (!email || !email.includes("@")) return "";
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}•••@${domain}`;
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("8801")) return "0" + digits.slice(3);
  if (digits.startsWith("880")) return "0" + digits.slice(3);
  if (digits.startsWith("1") && digits.length === 10) return "0" + digits;
  return digits;
}

export function firstImage(images: unknown): string | null {
  if (Array.isArray(images)) {
    const first = images.find((x) => typeof x === "string" && x.trim());
    return first ?? null;
  }
  if (typeof images === "string" && images.trim()) return images;
  return null;
}

/** Plain-text excerpt from a markdown-ish body. */
export function excerpt(text: string | null | undefined, max = 160): string {
  const clean = (text ?? "")
    .replace(/[#*_>`-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
}

export function sanitizeSearch(q: string): string {
  return q.replace(/[%,()*]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}
