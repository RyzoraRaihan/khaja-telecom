"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSessionClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { safeNextPath } from "@/lib/auth";
import { addressSchema, firstError, phoneSchema } from "@/lib/validators";
import { SITE_URL } from "@/lib/constants";
import type { ActionState } from "@/components/action-form";

function fail(message: string): ActionState {
  return { ok: false, message };
}

function authMessage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email or password is not correct.";
  if (m.includes("email not confirmed")) return "Please confirm your email first. Check your inbox for the link.";
  if (m.includes("already registered") || m.includes("already been registered")) return "This email is already registered. Please sign in.";
  if (m.includes("password should be") || m.includes("password is too")) return "Password must be at least 8 characters.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a few minutes.";
  if (m.includes("fetch failed") || m.includes("network")) return "Cannot reach the authentication service. Check the Supabase keys.";
  return "Something went wrong. Please try again.";
}

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limit = rateLimit(await clientKey("login"), 12, 5 * 60_000);
  if (!limit.ok) return fail("Too many attempts. Please wait a few minutes.");
  if (!isSupabaseConfigured()) return fail("Authentication is not configured yet.");
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return fail(firstError(parsed.error));
  const sb = await createSessionClient();
  const { error } = await sb.auth.signInWithPassword({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
  });
  if (error) return fail(authMessage(error.message));
  redirect(safeNextPath(String(formData.get("next") ?? ""), "/account"));
}

const registerSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? phoneSchema.parse(v) : "")),
  password: z.string().min(8, "Password must be at least 8 characters.").max(100),
});

export async function register(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limit = rateLimit(await clientKey("register"), 6, 10 * 60_000);
  if (!limit.ok) return fail("Too many attempts. Please wait a few minutes.");
  if (!isSupabaseConfigured()) return fail("Authentication is not configured yet.");
  const parsed = registerSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    password: formData.get("password"),
  });
  if (!parsed.success) return fail(firstError(parsed.error));

  const sb = await createSessionClient();
  const { data, error } = await sb.auth.signUp({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name, phone: parsed.data.phone || null },
      emailRedirectTo: `${SITE_URL}/auth/callback?next=/account`,
    },
  });
  if (error) return fail(authMessage(error.message));

  if (data.session && data.user) {
    await sb.from("ryzora_profiles").upsert(
      {
        id: data.user.id,
        full_name: parsed.data.full_name,
        phone: parsed.data.phone || null,
        email: parsed.data.email.toLowerCase(),
      },
      { onConflict: "id" },
    );
    redirect("/account");
  }
  return {
    ok: true,
    message: "Account created. Check your email for the confirmation link, then sign in.",
  };
}

export async function logout(): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = await createSessionClient();
    await sb.auth.signOut();
  }
  redirect("/");
}

export async function forgotPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const limit = rateLimit(await clientKey("forgot"), 5, 10 * 60_000);
  if (!limit.ok) return fail("Too many attempts. Please wait a few minutes.");
  if (!isSupabaseConfigured()) return fail("Authentication is not configured yet.");
  const parsed = z.string().trim().email("Enter a valid email address.").safeParse(formData.get("email"));
  if (!parsed.success) return fail(firstError(parsed.error));
  const sb = await createSessionClient();
  await sb.auth.resetPasswordForEmail(parsed.data.toLowerCase(), {
    redirectTo: `${SITE_URL}/auth/callback?next=/reset-password`,
  });
  return { ok: true, message: "If an account exists for this email, a password reset link is on the way." };
}

export async function resetPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return fail("Authentication is not configured yet.");
  const parsed = z
    .object({
      password: z.string().min(8, "Password must be at least 8 characters.").max(100),
      confirm: z.string(),
    })
    .refine((v) => v.password === v.confirm, { message: "Passwords do not match." })
    .safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return fail(firstError(parsed.error));
  const sb = await createSessionClient();
  const { data: userData } = await sb.auth.getUser();
  if (!userData.user) return fail("Your reset link has expired. Please request a new one.");
  const { error } = await sb.auth.updateUser({ password: parsed.data.password });
  if (error) return fail(authMessage(error.message));
  redirect("/account");
}

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return fail("Not configured.");
  const parsed = z
    .object({
      full_name: z.string().trim().min(2, "Enter your full name.").max(80),
      phone: z
        .string()
        .trim()
        .optional()
        .transform((v) => (v ? phoneSchema.parse(v) : "")),
    })
    .safeParse({ full_name: formData.get("full_name"), phone: formData.get("phone") ?? "" });
  if (!parsed.success) return fail(firstError(parsed.error));
  const sb = await createSessionClient();
  const { data: userData } = await sb.auth.getUser();
  if (!userData.user) return fail("Please sign in again.");
  const { error } = await sb.auth.updateUser({
    data: { full_name: parsed.data.full_name, phone: parsed.data.phone || null },
  });
  if (error) return fail(authMessage(error.message));
  const { error: profileError } = await sb.from("ryzora_profiles").upsert(
    {
      id: userData.user.id,
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
      email: userData.user.email ?? null,
    },
    { onConflict: "id" },
  );
  if (profileError) return fail("Profile saved to login, but the profile table is not migrated yet.");
  revalidatePath("/account");
  return { ok: true, message: "Profile updated." };
}

export async function changePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return fail("Not configured.");
  const parsed = z
    .object({
      current: z.string().min(1, "Enter your current password."),
      password: z.string().min(8, "New password must be at least 8 characters.").max(100),
      confirm: z.string(),
    })
    .refine((v) => v.password === v.confirm, { message: "New passwords do not match." })
    .safeParse({
      current: formData.get("current"),
      password: formData.get("password"),
      confirm: formData.get("confirm"),
    });
  if (!parsed.success) return fail(firstError(parsed.error));
  const sb = await createSessionClient();
  const { data: userData } = await sb.auth.getUser();
  if (!userData.user?.email) return fail("Please sign in again.");
  const { error: verifyError } = await sb.auth.signInWithPassword({
    email: userData.user.email,
    password: parsed.data.current,
  });
  if (verifyError) return fail("Current password is not correct.");
  const { error } = await sb.auth.updateUser({ password: parsed.data.password });
  if (error) return fail(authMessage(error.message));
  return { ok: true, message: "Password changed." };
}

/* ───────────── Addresses ───────────── */

export async function saveAddress(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return fail("Not configured.");
  const parsed = addressSchema.safeParse({
    id: formData.get("id") ?? "",
    label: formData.get("label") || "Home",
    full_name: formData.get("full_name"),
    phone: formData.get("phone"),
    division: formData.get("division"),
    district: formData.get("district"),
    upazila: formData.get("upazila"),
    address: formData.get("address"),
    is_default: formData.get("is_default") === "1",
  });
  if (!parsed.success) return fail(firstError(parsed.error));
  const sb = await createSessionClient();
  const { data: userData } = await sb.auth.getUser();
  if (!userData.user) return fail("Please sign in again.");
  const uid = userData.user.id;
  const row = {
    user_id: uid,
    label: parsed.data.label,
    full_name: parsed.data.full_name,
    phone: parsed.data.phone,
    division: parsed.data.division,
    district: parsed.data.district,
    upazila: parsed.data.upazila,
    address: parsed.data.address,
    is_default: Boolean(parsed.data.is_default),
  };
  if (row.is_default) {
    await sb.from("ryzora_addresses").update({ is_default: false }).eq("user_id", uid);
  }
  const { error } = parsed.data.id
    ? await sb.from("ryzora_addresses").update(row).eq("id", parsed.data.id).eq("user_id", uid)
    : await sb.from("ryzora_addresses").insert(row);
  if (error) return fail("Could not save the address. Please try again.");
  revalidatePath("/account/addresses");
  return { ok: true, message: parsed.data.id ? "Address updated." : "Address added." };
}

export async function deleteAddress(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id || !isSupabaseConfigured()) return;
  const sb = await createSessionClient();
  const { data: userData } = await sb.auth.getUser();
  if (!userData.user) return;
  await sb.from("ryzora_addresses").delete().eq("id", id).eq("user_id", userData.user.id);
  revalidatePath("/account/addresses");
}

export async function setDefaultAddress(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id || !isSupabaseConfigured()) return;
  const sb = await createSessionClient();
  const { data: userData } = await sb.auth.getUser();
  if (!userData.user) return;
  await sb.from("ryzora_addresses").update({ is_default: false }).eq("user_id", userData.user.id);
  await sb.from("ryzora_addresses").update({ is_default: true }).eq("id", id).eq("user_id", userData.user.id);
  revalidatePath("/account/addresses");
}
