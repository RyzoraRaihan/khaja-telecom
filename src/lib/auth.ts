import "server-only";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createAdminClient, createSessionClient, hasServiceRole, isSupabaseConfigured, SUPABASE_SERVICE_KEY } from "./supabase/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./supabase/server";
import type { AdminMember } from "./types";
import { canAccessPath, type AdminRole } from "./constants";

export async function getSessionUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const sb = await createSessionClient();
    const { data } = await sb.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
}

export type AdminContext = {
  user: User;
  member: AdminMember;
};

function serviceClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Returns the admin member record for a signed-in user. If no active admin
 * exists yet and the user's email matches ADMIN_EMAIL, that user is promoted
 * to owner (bootstrap for a fresh install).
 */
export async function getAdminMember(user: User | null): Promise<AdminMember | null> {
  if (!user) return null;
  try {
    const sb = await createSessionClient();
    const { data } = await sb
      .from("ryzora_admin_members")
      .select("user_id,email,full_name,role,active,created_at")
      .eq("user_id", user.id)
      .limit(1);
    let member = (data?.[0] as AdminMember | undefined) ?? null;

    if (!member && hasServiceRole()) {
      const admin = serviceClient();
      const { count } = await admin
        .from("ryzora_admin_members")
        .select("*", { count: "exact", head: true })
        .eq("active", true);
      const bootstrapEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
      if ((count ?? 0) === 0 && bootstrapEmail && (user.email ?? "").toLowerCase() === bootstrapEmail) {
        const { data: inserted } = await admin
          .from("ryzora_admin_members")
          .upsert(
            {
              user_id: user.id,
              email: user.email,
              full_name: (user.user_metadata?.full_name as string | undefined) ?? user.email,
              role: "owner",
              active: true,
            },
            { onConflict: "user_id" },
          )
          .select("user_id,email,full_name,role,active,created_at")
          .single();
        member = (inserted as AdminMember | undefined) ?? null;
      }
    }
    if (!member || !member.active) return null;
    return member;
  } catch (error) {
    console.error("getAdminMember failed", error);
    return null;
  }
}

export async function getAdmin(): Promise<AdminContext | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const member = await getAdminMember(user);
  if (!member) return null;
  return { user, member };
}

type Section = "dashboard" | "products" | "categories" | "orders" | "customers" | "inventory" | "coupons" | "content" | "payments" | "delivery" | "settings" | "staff" | "activity";

const SECTION_PATH: Record<Section, string> = {
  dashboard: "/admin",
  products: "/admin/products",
  categories: "/admin/categories",
  orders: "/admin/orders",
  customers: "/admin/customers",
  inventory: "/admin/inventory",
  coupons: "/admin/coupons",
  content: "/admin/content",
  payments: "/admin/payments",
  delivery: "/admin/delivery",
  settings: "/admin/settings",
  staff: "/admin/staff",
  activity: "/admin/activity",
};

export function canAccessSection(role: AdminRole, section: Section): boolean {
  return canAccessPath(role, SECTION_PATH[section]);
}

/** Page guard for the admin area. Redirects to login when not authorized. */
export async function requireAdmin(section: Section = "dashboard"): Promise<AdminContext> {
  if (!isSupabaseConfigured()) redirect("/admin/login?error=not_configured");
  const ctx = await getAdmin();
  if (!ctx) redirect("/admin/login?error=forbidden");
  if (!canAccessSection(ctx.member.role, section)) redirect("/admin?error=forbidden");
  return ctx;
}

/** Server action guard. Use instead of requireAdmin so actions return a message. */
export async function assertAdmin(section: Section = "dashboard"): Promise<AdminContext> {
  if (!isSupabaseConfigured()) throw new Error("Database is not configured. Set the Supabase environment variables.");
  if (!hasServiceRole()) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set. Admin writes are disabled.");
  const ctx = await getAdmin();
  if (!ctx) throw new Error("You are not signed in as an admin.");
  if (!canAccessSection(ctx.member.role, section)) throw new Error("Your role does not allow this action.");
  return ctx;
}

export async function requireUser(nextPath = "/account"): Promise<User> {
  if (!isSupabaseConfigured()) redirect("/login?error=not_configured");
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export function safeNextPath(next: string | null | undefined, fallback = "/account"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

export { createAdminClient };
