import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { ProfileForm, ChangePasswordForm } from "@/components/store/auth-forms";
import { formatDate, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/account");
  const sb = await createSessionClient();

  const [{ data: profile }, { data: orders }] = await Promise.all([
    sb.from("ryzora_profiles").select("full_name,phone").eq("id", user.id).limit(1),
    sb.from("ryzora_orders").select("total,status,created_at").eq("user_id", user.id),
  ]);

  const fullName = (profile?.[0]?.full_name as string | undefined) ?? (user.user_metadata?.full_name as string | undefined) ?? "";
  const phone = (profile?.[0]?.phone as string | undefined) ?? (user.user_metadata?.phone as string | undefined) ?? "";
  const list = orders ?? [];
  const spent = list
    .filter((o: { status?: string }) => o.status !== "cancelled" && o.status !== "refunded")
    .reduce((s: number, o: { total?: number }) => s + Number(o.total ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs text-muted">Total orders</p>
          <p className="mt-1 text-2xl font-semibold">{list.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-muted">Total spent</p>
          <p className="mt-1 text-2xl font-semibold">{formatMoney(spent)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-muted">Member since</p>
          <p className="mt-1 text-2xl font-semibold">{formatDate(user.created_at)}</p>
        </div>
      </div>

      <section className="card p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Profile details</h2>
        <p className="mt-1 text-sm text-muted">Keep your name and phone up to date for order updates.</p>
        <div className="mt-5">
          <ProfileForm fullName={fullName} phone={phone} email={user.email ?? ""} />
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Password</h2>
        <p className="mt-1 text-sm text-muted">Use at least 8 characters. You stay signed in on this device.</p>
        <div className="mt-5">
          <ChangePasswordForm />
        </div>
      </section>

      <div className="card flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
        <p className="text-ink-soft">Looking for an order placed as a guest?</p>
        <Link href="/track" className="btn btn-outline btn-sm">Track an order</Link>
      </div>
    </div>
  );
}
