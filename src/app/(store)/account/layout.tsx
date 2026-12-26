import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AccountNav } from "@/components/store/account-nav";

export const metadata: Metadata = { title: "My Account", robots: { index: false, follow: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireUser("/account");
  return (
    <div className="wrap py-8 sm:py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">My account</h1>
      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <AccountNav />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
