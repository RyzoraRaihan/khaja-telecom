import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase Auth session on protected areas and sends
 * signed-out visitors to the right login page. Role checks happen in the
 * admin layout and in every server action.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const isAccountRoute = pathname.startsWith("/account");

  if (!isAdminRoute && !isAccountRoute) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return isAdminRoute
      ? NextResponse.redirect(new URL("/admin/login?error=not_configured", request.url))
      : NextResponse.redirect(new URL("/login?error=not_configured", request.url));
  }

  let response = NextResponse.next({ request });

  try {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    const user = data.user;

    if (!user && isAdminRoute) {
      const redirect = NextResponse.redirect(new URL("/admin/login", request.url));
      response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
      return redirect;
    }
    if (!user && isAccountRoute) {
      const next = encodeURIComponent(pathname);
      const redirect = NextResponse.redirect(new URL(`/login?next=${next}`, request.url));
      response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
      return redirect;
    }
    return response;
  } catch (error) {
    console.error("middleware auth check failed", error);
    return response;
  }
}

export default proxy;

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};
