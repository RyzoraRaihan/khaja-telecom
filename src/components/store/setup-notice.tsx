import { isSupabaseConfigured, hasServiceRole } from "@/lib/supabase/server";

/** Honest setup banner: shown only while the project has no database connection. */
export function SetupNotice() {
  if (isSupabaseConfigured()) return null;
  return (
    <div className="wrap pt-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <p className="font-medium">Database not connected</p>
        <p className="mt-1 text-[13px] leading-relaxed">
          Set <code className="rounded bg-white px-1">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
          <code className="rounded bg-white px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> and{" "}
          <code className="rounded bg-white px-1">SUPABASE_SERVICE_ROLE_KEY</code> in your environment, then run the
          migration in <code className="rounded bg-white px-1">supabase/migrations</code>. Product data, orders and
          admin tools start working as soon as the connection is in place.
        </p>
      </div>
    </div>
  );
}

export function serviceWarnings(): string[] {
  if (!isSupabaseConfigured()) return [];
  const list: string[] = [];
  if (!hasServiceRole()) list.push("SUPABASE_SERVICE_ROLE_KEY is missing: checkout, reviews and admin writes are disabled.");
  return list;
}
