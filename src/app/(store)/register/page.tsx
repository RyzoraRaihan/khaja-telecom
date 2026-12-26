import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/store/auth-forms";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: true } };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect("/account");
  return (
    <div className="wrap flex justify-center py-12">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <p className="eyebrow">Join RYZORA</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="mt-2 text-sm text-muted">Track orders, save addresses and review products you buy.</p>
        {!isSupabaseConfigured() ? (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
            Registration is not configured yet. Add the Supabase environment variables first.
          </p>
        ) : null}
        <div className="mt-6">
          <RegisterForm />
        </div>
        <p className="mt-5 text-center text-sm text-ink-soft">
          Already have an account? <Link href="/login" className="link-quiet">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
