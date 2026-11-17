import { NextResponse, type NextRequest } from "next/server";

// Optimistic checks only (see Next.js "Proxy" docs): the API re-checks every customer request.
//  * /home/* (the customer account) needs a session cookie, otherwise → /login?next=…
//  * When the short-lived access token has expired but the refresh token is still there, swap it
//    for a new pair before the page renders (pages can read cookies but can't set them).

const ACCESS = "tc_at";
const REFRESH = "tc_rt";

export async function proxy(request: NextRequest) {
  const access = request.cookies.get(ACCESS)?.value;
  const refresh = request.cookies.get(REFRESH)?.value;
  const isAccount = request.nextUrl.pathname === "/home" || request.nextUrl.pathname.startsWith("/home/");

  if (!access && refresh && process.env.THINKCART_API_URL) {
    const ip = request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || request.headers.get("x-real-ip");
    const renewed = await renew(refresh, ip);
    if (renewed) {
      // Make the new token visible to this request's render, and store both cookies.
      request.cookies.set(ACCESS, renewed.accessToken);
      const response = NextResponse.next({ request });
      const secure = process.env.NODE_ENV === "production";
      response.cookies.set(ACCESS, renewed.accessToken, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: renewed.expiresIn });
      response.cookies.set(REFRESH, renewed.refreshToken, {
        httpOnly: true,
        sameSite: "lax",
        secure,
        path: "/",
        expires: new Date(renewed.refreshTokenExpiresAt),
      });
      return response;
    }
    if (isAccount) return toLogin(request, true);
  }

  if (isAccount && !access && !refresh) return toLogin(request, false);
  return NextResponse.next();
}

function toLogin(request: NextRequest, clear: boolean) {
  const url = new URL("/login", request.url);
  url.searchParams.set("next", request.nextUrl.pathname);
  const response = NextResponse.redirect(url);
  if (clear) response.cookies.delete(REFRESH);
  return response;
}

async function renew(refreshToken: string, ip: string | null) {
  try {
    const api = process.env.THINKCART_API_URL!.replace(/\/+$/, "");
    const tokenResponse = await fetch(`${api}/api/security/integration/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId: process.env.THINKCART_CLIENT_ID, clientSecret: process.env.THINKCART_CLIENT_SECRET }),
    });
    if (!tokenResponse.ok) return null;
    const { accessToken: storefrontToken } = (await tokenResponse.json()) as { accessToken: string };

    const response = await fetch(`${api}/api/thinkcart/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${storefrontToken}`,
        ...(ip ? { "X-Forwarded-For": ip } : {}),
      },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) return null;
    return (await response.json()) as { accessToken: string; expiresIn: number; refreshToken: string; refreshTokenExpiresAt: string };
  } catch {
    return null;
  }
}

export const config = {
  // Pages only — skip API routes, Next internals and static files.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|art/|banners/|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
