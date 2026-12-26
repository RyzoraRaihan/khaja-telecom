import "server-only";
import { headers } from "next/headers";

type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5000;

/**
 * Small in-memory fixed-window limiter for public forms and order tracking.
 * It protects a single server instance. Use a shared store (for example
 * Upstash/Redis) when you run several instances behind a load balancer.
 */
export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (buckets.size > MAX_KEYS) {
    for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((bucket.reset - now) / 1000)) };
  }
  return { ok: true, retryAfterSec: 0 };
}

export async function clientKey(prefix: string): Promise<string> {
  try {
    const h = await headers();
    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
    return `${prefix}:${ip}`;
  } catch {
    return `${prefix}:unknown`;
  }
}
