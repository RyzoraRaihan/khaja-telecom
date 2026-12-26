import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { getAdmin } from "@/lib/auth";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const ctx = await getAdmin();
  if (ctx) redirect("/admin");

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Image src="/brand/ryzora-logo.svg" alt="RYZORA" width={150} height={38} className="h-8 w-auto" priority />
        </div>
        <div className="card p-6 sm:p-7">
          <p className="eyebrow">Admin panel</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1.5 text-sm text-muted">For RYZORA staff only.</p>

          {!isSupabaseConfigured() ? (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
              Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY first.
            </p>
          ) : null}
          {isSupabaseConfigured() && !hasServiceRole() ? (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
              SUPABASE_SERVICE_ROLE_KEY is missing. Admin writes (products, orders, uploads) stay disabled until it is set.
            </p>
          ) : null}
          {sp.error === "forbidden" ? (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              Your account is not an active admin, or your role does not allow that page.
            </p>
          ) : null}
          {sp.error === "not_configured" ? (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
              Database not connected. Configure the environment first.
            </p>
          ) : null}

          <div className="mt-6">
            <AdminLoginForm />
          </div>
          <p className="mt-5 text-xs leading-relaxed text-muted">
            Use a Supabase Auth email and password. The account must be listed in <code>ryzora_admin_members</code>.
            For the first login, set <code>ADMIN_EMAIL</code> to your email: when no admin exists yet, that account
            becomes the owner automatically.
          </p>
        </div>
        <p className="mt-5 text-center text-xs text-muted">
          <a href="/" className="link-quiet">← Back to the RYZORA store</a>
        </p>
      </div>
    </div>
  );
}
