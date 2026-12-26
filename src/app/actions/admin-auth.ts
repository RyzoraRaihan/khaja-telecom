"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSessionClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getAdminMember } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { firstError } from "@/lib/validators";
import type { ActionState } from "@/components/action-form";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export async function adminLogin(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limit = rateLimit(await clientKey("admin_login"), 8, 5 * 60_000);
  if (!limit.ok) return { ok: false, message: "Too many attempts. Please wait a few minutes." };
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Supabase is not configured yet. Add the environment variables first." };
  }
  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };

  const sb = await createSessionClient();
  const { data, error } = await sb.auth.signInWithPassword({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
  });
  if (error || !data.user) {
    return { ok: false, message: "Email or password is not correct." };
  }
  const member = await getAdminMember(data.user);
  if (!member) {
    await sb.auth.signOut();
    return {
      ok: false,
      message: "This account is not an active admin. Ask the owner to add it in Staff management.",
    };
  }
  redirect("/admin");
}

export async function adminLogout(): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = await createSessionClient();
    await sb.auth.signOut();
  }
  redirect("/admin/login");
}
