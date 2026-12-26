import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/constants";

export const dynamic = "force-dynamic";

/** Exchanges the email confirmation / password reset code for a session. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/account";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/account";

  if (code) {
    try {
      const sb = await createSessionClient();
      const { error } = await sb.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(`${SITE_URL}${safeNext}`);
    } catch (error) {
      console.error("auth callback failed", error);
    }
  }
  return NextResponse.redirect(`${SITE_URL}/login?error=link_expired`);
}
