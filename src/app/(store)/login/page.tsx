import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/store/auth-forms";
import { getSessionUser, safeNextPath } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: true } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next, "/account");
  const user = await getSessionUser();
  if (user) redirect(next);

  return (
    <div className="wrap flex justify-center py-12">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <p className="eyebrow">Welcome back</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Sign in to RYZORA</h1>
        <p className="mt-2 text-sm text-muted">See your orders, save addresses and check out faster.</p>
        {!isSupabaseConfigured() ? (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
            Authentication is not configured yet. Add the Supabase environment variables first.
          </p>
        ) : null}
        {sp.error === "link_expired" ? (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            That link is no longer valid. Please request a new one.
          </p>
        ) : null}
        <div className="mt-6">
          <LoginForm next={next} />
        </div>
        <p className="mt-5 text-center text-sm text-ink-soft">
          New to RYZORA? <Link href="/register" className="link-quiet">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
