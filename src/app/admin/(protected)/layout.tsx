import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin/sidebar";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/admin/login?error=not_configured");
  const ctx = await getAdmin();
  if (!ctx) redirect("/admin/login?error=forbidden");

  return (
    <div className="flex min-h-screen bg-paper">
      <AdminSidebar member={{ full_name: ctx.member.full_name, email: ctx.member.email, role: ctx.member.role }} />
      <div className="min-w-0 flex-1">
        {!hasServiceRole() ? (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 sm:px-6">
            SUPABASE_SERVICE_ROLE_KEY is not set. You can view data, but saving changes is disabled.
          </div>
        ) : null}
        <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
