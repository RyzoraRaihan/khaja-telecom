import { requireUser } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { AddressForm } from "@/components/store/auth-forms";
import { deleteAddress, setDefaultAddress } from "@/app/actions/auth";
import { DIVISIONS } from "@/lib/constants";

export const dynamic = "force-dynamic";

type AddressRow = {
  id: string;
  label: string;
  full_name: string;
  phone: string;
  division: string;
  district: string;
  upazila: string;
  address: string;
  is_default: boolean;
};

export default async function AddressesPage() {
  const user = await requireUser("/account/addresses");
  const sb = await createSessionClient();
  const { data } = await sb.from("ryzora_addresses").select("*").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at", { ascending: false });
  const addresses = (data ?? []) as AddressRow[];
  const divisions = [...new Set([...DIVISIONS, ...addresses.map((a) => a.division).filter(Boolean)])];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Saved addresses</h2>
        <p className="mt-1 text-sm text-muted">Manage the addresses you use most often.</p>
      </div>

      {addresses.length === 0 ? (
        <p className="card px-5 py-8 text-center text-sm text-muted">No saved addresses yet. Add one below.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {a.label}
                  {a.is_default ? <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-medium uppercase text-white">Default</span> : null}
                </p>
                <div className="flex gap-2">
                  {!a.is_default ? (
                    <form action={setDefaultAddress}>
                      <input type="hidden" name="id" value={a.id} />
                      <button type="submit" className="text-xs text-ink-soft underline hover:text-ink">Set default</button>
                    </form>
                  ) : null}
                  <form action={deleteAddress}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="text-xs text-red-700 underline hover:text-red-900">Delete</button>
                  </form>
                </div>
              </div>
              <p className="mt-2 text-sm text-ink-soft">
                {a.full_name} · {a.phone}
                <br />
                {a.address}, {a.upazila}, {a.district}, {a.division}
              </p>
            </li>
          ))}
        </ul>
      )}

      <details className="card p-5">
        <summary className="cursor-pointer text-sm font-semibold">Add a new address</summary>
        <div className="mt-4">
          <AddressForm divisions={divisions} />
        </div>
      </details>
    </div>
  );
}
