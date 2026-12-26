import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/store/auth-forms";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Set a new password", robots: { index: false, follow: false } };

export default async function ResetPasswordPage() {
  const user = await getSessionUser();
  return (
    <div className="wrap flex justify-center py-12">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <p className="eyebrow">Account security</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Set a new password</h1>
        {user ? (
          <div className="mt-6">
            <ResetForm />
          </div>
        ) : (
          <>
            <p className="mt-3 text-sm text-ink-soft">
              Open this page from the reset link in your email. The link is valid for a short time.
            </p>
            <Link href="/forgot-password" className="btn btn-dark mt-6">Request a new link</Link>
          </>
        )}
      </div>
    </div>
  );
}
