import "server-only";
import { cookies, headers } from "next/headers";
import { COOKIE, config } from "./config";
import type { AuthResponse } from "./types";

const base = { httpOnly: true, sameSite: "lax" as const, secure: config.secureCookies, path: "/" };

export async function getCustomerToken(): Promise<string | null> {
  return (await cookies()).get(COOKIE.accessToken)?.value ?? null;
}

export async function getRefreshToken(): Promise<string | null> {
  return (await cookies()).get(COOKIE.refreshToken)?.value ?? null;
}

/** Only callable from Server Actions and Route Handlers (cookies can't be set while rendering). */
export async function setAuthCookies(auth: AuthResponse): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE.accessToken, auth.accessToken, { ...base, maxAge: auth.expiresIn });
  jar.set(COOKIE.refreshToken, auth.refreshToken, { ...base, expires: new Date(auth.refreshTokenExpiresAt) });
}

export async function clearAuthCookies(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE.accessToken);
  jar.delete(COOKIE.refreshToken);
}

export async function getCartId(): Promise<string | null> {
  return (await cookies()).get(COOKIE.cart)?.value ?? null;
}

export async function setCartId(cartId: string): Promise<void> {
  (await cookies()).set(COOKIE.cart, cartId, { ...base, maxAge: 30 * 24 * 3600 });
}

export async function clearCartId(): Promise<void> {
  (await cookies()).delete(COOKIE.cart);
}

/**
 * The shopper's IP: the last X-Forwarded-For entry, which the reverse proxy in front of the storefront
 * (e.g. nginx with $proxy_add_x_forwarded_for) appends itself, so a client can't spoof it. Null when absent.
 */
export async function getClientIp(): Promise<string | null> {
  const list = (await headers()).get("x-forwarded-for");
  const last = list?.split(",").pop()?.trim();
  return last || (await headers()).get("x-real-ip");
}

/** The order just placed, so /order-success can show it without putting the phone number in the URL. */
export async function setLastOrder(orderNumber: string, phone: string): Promise<void> {
  (await cookies()).set(COOKIE.lastOrder, `${orderNumber}|${phone}`, { ...base, maxAge: 3600 });
}

export async function getLastOrder(): Promise<{ orderNumber: string; phone: string } | null> {
  const value = (await cookies()).get(COOKIE.lastOrder)?.value;
  if (!value) return null;
  const [orderNumber, phone] = value.split("|");
  return orderNumber && phone ? { orderNumber, phone } : null;
}
