import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/components/store/auth-forms";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: true } };

export default function ForgotPasswordPage() {
  return (
    <div className="wrap flex justify-center py-12">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <p className="eyebrow">Password help</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Reset your password</h1>
        <p className="mt-2 text-sm text-muted">Enter the email you registered with and we will send a reset link.</p>
        <div className="mt-6">
          <ForgotForm />
        </div>
        <p className="mt-5 text-center text-sm text-ink-soft">
          Remembered it? <Link href="/login" className="link-quiet">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
