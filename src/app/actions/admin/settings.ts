"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth";
import { createAdminClient, createSessionClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/audit";
import { districtSchema, firstError, paymentMethodSchema, settingsSchema } from "@/lib/validators";
import { ADMIN_ROLES, type AdminRole } from "@/lib/constants";
import { sslcommerzEnabled } from "@/lib/sslcommerz";
import { randomPassword } from "@/lib/tokens";
import type { ActionState } from "@/components/action-form";

const isRedirect = (e: unknown) => Boolean((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT"));

/* ───────────── Store settings ───────────── */

export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("settings");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = settingsSchema.safeParse({
    store_name: formData.get("store_name"),
    store_tagline: String(formData.get("store_tagline") ?? ""),
    store_phone: String(formData.get("store_phone") ?? ""),
    store_whatsapp: String(formData.get("store_whatsapp") ?? ""),
    store_email: String(formData.get("store_email") ?? ""),
    store_address: String(formData.get("store_address") ?? ""),
    invoice_prefix: String(formData.get("invoice_prefix") ?? ""),
    delivery_dhaka_charge: formData.get("delivery_dhaka_charge"),
    delivery_outside_charge: formData.get("delivery_outside_charge"),
    delivery_free_threshold: formData.get("delivery_free_threshold"),
    meta_title: String(formData.get("meta_title") ?? ""),
    meta_description: String(formData.get("meta_description") ?? ""),
    announcement_text: String(formData.get("announcement_text") ?? ""),
    flash_sale_ends_at: String(formData.get("flash_sale_ends_at") ?? ""),
  });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const db = createAdminClient();
  try {
    const rows = Object.entries(parsed.data).map(([key, value]) => ({ key, value: String(value ?? "") }));
    const { error } = await db.from("ryzora_settings").upsert(rows, { onConflict: "key" });
    if (error) return { ok: false, message: `Could not save settings: ${error.message}` };
    await logActivity(ctx, "settings.update", "ryzora_settings", null, { keys: rows.map((r) => r.key) });
    revalidatePath("/", "layout");
    return { ok: true, message: "Settings saved." };
  } catch {
    return { ok: false, message: "Could not save settings." };
  }
}

/* ───────────── Payment methods ───────────── */

export async function savePaymentMethod(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("payments");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = paymentMethodSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    account_number: String(formData.get("account_number") ?? ""),
    account_type: String(formData.get("account_type") ?? ""),
    instructions: String(formData.get("instructions") ?? ""),
    enabled: formData.get("enabled") === "1",
    sort_order: formData.get("sort_order") ?? 0,
  });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const d = parsed.data;
  if (d.code === "sslcommerz" && d.enabled && !sslcommerzEnabled()) {
    return { ok: false, message: "Set SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD before enabling SSLCommerz." };
  }
  if (["bkash", "nagad", "rocket", "upay"].includes(d.code) && d.enabled && !d.account_number) {
    return { ok: false, message: "Add the merchant account number before enabling this wallet." };
  }
  const db = createAdminClient();
  const { error } = await db.from("ryzora_payment_methods").upsert(
    {
      code: d.code,
      name: d.name,
      account_number: d.account_number || null,
      account_type: d.account_type || null,
      instructions: d.instructions || null,
      enabled: Boolean(d.enabled),
      sort_order: d.sort_order ?? 0,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "code" },
  );
  if (error) return { ok: false, message: `Could not save the payment method: ${error.message}` };
  await logActivity(ctx, "payment_method.update", "ryzora_payment_methods", d.code, { enabled: Boolean(d.enabled) });
  revalidatePath("/admin/payments");
  revalidatePath("/checkout");
  return { ok: true, message: `${d.name} saved.` };
}

/* ───────────── Delivery: districts and upazilas ───────────── */

export async function saveDistrict(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("delivery");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const parsed = districtSchema.safeParse({
    division: formData.get("division"),
    name: formData.get("name"),
    charge: String(formData.get("charge") ?? ""),
  });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const db = createAdminClient();
  const { error } = await db
    .from("ryzora_districts")
    .upsert({ division: parsed.data.division, name: parsed.data.name, charge: parsed.data.charge, active: true }, { onConflict: "division,name" });
  if (error) return { ok: false, message: `Could not save the district: ${error.message}` };
  await logActivity(ctx, "district.save", "ryzora_districts", null, parsed.data);
  revalidatePath("/admin/delivery");
  return { ok: true, message: `${parsed.data.name} saved.` };
}

export async function deleteDistrict(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("delivery");
  const id = Number(formData.get("id") ?? 0);
  if (!id) redirect("/admin/delivery?error=Missing+district+id");
  const db = createAdminClient();
  await db.from("ryzora_districts").delete().eq("id", id);
  await logActivity(ctx, "district.delete", "ryzora_districts", String(id));
  revalidatePath("/admin/delivery");
  redirect("/admin/delivery?notice=district_deleted");
}

export async function addUpazila(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("delivery");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const districtId = Number(formData.get("district_id") ?? 0);
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  if (!districtId) return { ok: false, message: "Select a district." };
  if (name.length < 2) return { ok: false, message: "Enter the upazila name." };
  const db = createAdminClient();
  const { error } = await db.from("ryzora_upazilas").upsert({ district_id: districtId, name }, { onConflict: "district_id,name" });
  if (error) return { ok: false, message: `Could not add the upazila: ${error.message}` };
  await logActivity(ctx, "upazila.add", "ryzora_upazilas", null, { district_id: districtId, name });
  revalidatePath("/admin/delivery");
  return { ok: true, message: `${name} added.` };
}

export async function deleteUpazila(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("delivery");
  const id = Number(formData.get("id") ?? 0);
  if (!id) redirect("/admin/delivery?error=Missing+upazila+id");
  const db = createAdminClient();
  await db.from("ryzora_upazilas").delete().eq("id", id);
  await logActivity(ctx, "upazila.delete", "ryzora_upazilas", String(id));
  revalidatePath("/admin/delivery");
  redirect("/admin/delivery?notice=upazila_deleted");
}

/* ───────────── Staff management ───────────── */

async function listAllAuthUsers() {
  const db = createAdminClient();
  const all: { id: string; email?: string }[] = [];
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) break;
    all.push(...data.users.map((u) => ({ id: u.id, email: u.email ?? undefined })));
    if (data.users.length < 200) break;
  }
  return all;
}

async function activeOwnerCount(excludeUserId?: string): Promise<number> {
  const db = createAdminClient();
  const { data } = await db.from("ryzora_admin_members").select("user_id").eq("role", "owner").eq("active", true);
  return (data ?? []).filter((r: { user_id: string }) => r.user_id !== excludeUserId).length;
}

export async function saveStaff(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("staff");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("full_name") ?? "").trim().slice(0, 80);
  const role = String(formData.get("role") ?? "staff") as AdminRole;
  const passwordInput = String(formData.get("password") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "Enter a valid email address." };
  if (!ADMIN_ROLES.includes(role)) return { ok: false, message: "Choose a valid role." };
  if (passwordInput && passwordInput.length < 8) return { ok: false, message: "Password must be at least 8 characters." };

  const db = createAdminClient();
  try {
    let userId: string | null = null;
    let generatedPassword: string | null = null;
    const users = await listAllAuthUsers();
    const existing = users.find((u) => (u.email ?? "").toLowerCase() === email);
    if (existing) {
      userId = existing.id;
    } else {
      const password = passwordInput || randomPassword();
      if (!passwordInput) generatedPassword = password;
      const { data: created, error } = await db.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName || email.split("@")[0] },
      });
      if (error || !created.user) return { ok: false, message: `Could not create the login: ${error?.message ?? "unknown error"}` };
      userId = created.user.id;
    }

    const { error: memberError } = await db.from("ryzora_admin_members").upsert(
      { user_id: userId, email, full_name: fullName || null, role, active: true },
      { onConflict: "user_id" },
    );
    if (memberError) return { ok: false, message: `Could not save staff access: ${memberError.message}` };
    await logActivity(ctx, "staff.save", "ryzora_admin_members", userId, { email, role });
    revalidatePath("/admin/staff");
    if (generatedPassword) {
      return {
        ok: true,
        message: `Staff account created. One-time password: ${generatedPassword} — share it securely. The new member can change it in Settings.`,
      };
    }
    return { ok: true, message: existing ? `${email} already had a login; admin access saved.` : `Staff account created for ${email}.` };
  } catch {
    return { ok: false, message: "Could not save the staff member." };
  }
}

export async function updateStaff(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("staff");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "") as AdminRole;
  const active = formData.get("active") === "1";
  if (!userId || !ADMIN_ROLES.includes(role)) return { ok: false, message: "Choose a valid role." };
  if (userId === ctx.user.id && (!active || role !== "owner")) {
    if ((await activeOwnerCount(userId)) === 0) {
      return { ok: false, message: "You are the last active owner. Promote another owner first." };
    }
  }
  const db = createAdminClient();
  const { data: current } = await db.from("ryzora_admin_members").select("role,active").eq("user_id", userId).limit(1);
  if (current?.[0]?.role === "owner" && current?.[0]?.active && (!active || role !== "owner")) {
    if ((await activeOwnerCount(userId)) === 0) {
      return { ok: false, message: "At least one active owner is required." };
    }
  }
  const { error } = await db.from("ryzora_admin_members").update({ role, active }).eq("user_id", userId);
  if (error) return { ok: false, message: "Could not update the staff member." };
  await logActivity(ctx, "staff.update", "ryzora_admin_members", userId, { role, active });
  revalidatePath("/admin/staff");
  return { ok: true, message: "Staff member updated." };
}

export async function removeStaff(formData: FormData): Promise<void> {
  const ctx = await assertAdmin("staff");
  const userId = String(formData.get("user_id") ?? "");
  if (!userId) redirect("/admin/staff?error=Missing+staff+id");
  if (userId === ctx.user.id) redirect("/admin/staff?error=You+cannot+remove+your+own+access");
  const db = createAdminClient();
  const { data: current } = await db.from("ryzora_admin_members").select("role,active").eq("user_id", userId).limit(1);
  if (current?.[0]?.role === "owner" && current?.[0]?.active && (await activeOwnerCount(userId)) === 0) {
    redirect("/admin/staff?error=At+least+one+active+owner+is+required");
  }
  await db.from("ryzora_admin_members").delete().eq("user_id", userId);
  await logActivity(ctx, "staff.remove", "ryzora_admin_members", userId);
  revalidatePath("/admin/staff");
  redirect("/admin/staff?notice=removed");
}

/* ───────────── Admin profile and password ───────────── */

export async function updateAdminProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("settings");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const fullName = String(formData.get("full_name") ?? "").trim().slice(0, 80);
  if (fullName.length < 2) return { ok: false, message: "Enter your name." };
  const db = createAdminClient();
  const { error } = await db.from("ryzora_admin_members").update({ full_name: fullName }).eq("user_id", ctx.user.id);
  if (error) return { ok: false, message: "Could not save your profile." };
  await logActivity(ctx, "admin.profile_update", "ryzora_admin_members", ctx.user.id);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Profile updated." };
}

export async function changeAdminPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertAdmin("settings");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const current = String(formData.get("current") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { ok: false, message: "New password must be at least 8 characters." };
  if (password !== confirm) return { ok: false, message: "New passwords do not match." };
  const sb = await createSessionClient();
  const { data: userData } = await sb.auth.getUser();
  if (!userData.user?.email) return { ok: false, message: "Please sign in again." };
  const { error: verifyError } = await sb.auth.signInWithPassword({ email: userData.user.email, password: current });
  if (verifyError) return { ok: false, message: "Current password is not correct." };
  const { error } = await sb.auth.updateUser({ password });
  if (error) return { ok: false, message: "Could not change the password. Try a stronger password." };
  return { ok: true, message: "Password changed." };
}

export async function saveDeliveryCharges(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let ctx;
  try {
    ctx = await assertAdmin("delivery");
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const dhaka = Number(formData.get("delivery_dhaka_charge"));
  const outside = Number(formData.get("delivery_outside_charge"));
  const free = Number(formData.get("delivery_free_threshold"));
  if (![dhaka, outside, free].every((n) => Number.isFinite(n) && n >= 0)) {
    return { ok: false, message: "Enter valid charges (0 or more)." };
  }
  const db = createAdminClient();
  const { error } = await db.from("ryzora_settings").upsert(
    [
      { key: "delivery_dhaka_charge", value: String(dhaka) },
      { key: "delivery_outside_charge", value: String(outside) },
      { key: "delivery_free_threshold", value: String(free) },
    ],
    { onConflict: "key" },
  );
  if (error) return { ok: false, message: "Could not save delivery charges." };
  await logActivity(ctx, "settings.delivery_charges", "ryzora_settings", null, { dhaka, outside, free });
  revalidatePath("/", "layout");
  revalidatePath("/admin/delivery");
  return { ok: true, message: "Delivery charges saved. New orders use these values." };
}
