import "server-only";
import { headers } from "next/headers";
import { createAdminClient, hasServiceRole } from "./supabase/server";
import type { AdminContext } from "./auth";

/** Writes an audit record for a sensitive admin operation. Never throws. */
export async function logActivity(
  ctx: Pick<AdminContext, "user" | "member"> | null,
  action: string,
  entity?: string,
  entityId?: string | null,
  meta?: Record<string, unknown>,
): Promise<void> {
  if (!hasServiceRole()) return;
  try {
    const h = await headers();
    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || h.get("x-real-ip") || null;
    const admin = createAdminClient();
    await admin.from("ryzora_activity_logs").insert({
      actor_id: ctx?.user.id ?? null,
      actor_name: ctx?.member.full_name ?? ctx?.user.email ?? "system",
      actor_email: ctx?.user.email ?? null,
      action,
      entity: entity ?? null,
      entity_id: entityId ?? null,
      meta: { ...(meta ?? {}), ip },
    });
  } catch (error) {
    console.error("logActivity failed", error);
  }
}
