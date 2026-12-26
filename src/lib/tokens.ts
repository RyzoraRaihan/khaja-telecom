import "server-only";
import crypto from "node:crypto";

function secret(): string {
  return process.env.ORDER_TOKEN_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "ryzora-dev-token-secret";
}

export function signPayload(value: string): string {
  return crypto.createHmac("sha256", secret()).update(value).digest("hex").slice(0, 32);
}

export function verifySignature(value: string, signature: string): boolean {
  if (!signature) return false;
  const expected = signPayload(value);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function orderToken(orderNo: string): string {
  return signPayload(`order:${orderNo.trim().toUpperCase()}`);
}

export function verifyOrderToken(orderNo: string, token: string | null | undefined): boolean {
  if (!token) return false;
  return verifySignature(`order:${orderNo.trim().toUpperCase()}`, token);
}

export function randomPassword(length = 16): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += chars[bytes[i] % chars.length];
  return out;
}
