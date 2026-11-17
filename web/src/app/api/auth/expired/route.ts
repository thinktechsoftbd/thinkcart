import { NextResponse, type NextRequest } from "next/server";
import { COOKIE } from "@/lib/config";

/** Clears a session the API rejected, then sends the shopper to sign in again. */
export function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next");
  const target = new URL("/login", request.url);
  if (next && next.startsWith("/") && !next.startsWith("//")) target.searchParams.set("next", next);
  const response = NextResponse.redirect(target);
  response.cookies.delete(COOKIE.accessToken);
  response.cookies.delete(COOKIE.refreshToken);
  return response;
}
