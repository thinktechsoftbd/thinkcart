import "server-only";

/**
 * Server-side configuration. With THINKCART_API_URL unset the storefront runs on the built-in
 * mock catalogue and in-memory store, so every page works without the ERP API.
 */
export const config = {
  apiUrl: (process.env.THINKCART_API_URL ?? "").replace(/\/+$/, ""),
  clientId: process.env.THINKCART_CLIENT_ID ?? "",
  clientSecret: process.env.THINKCART_CLIENT_SECRET ?? "",
  secureCookies: process.env.NODE_ENV === "production",
};

export const isMockMode = config.apiUrl === "";

export const COOKIE = {
  cart: "tc_cart",
  accessToken: "tc_at",
  refreshToken: "tc_rt",
  lastOrder: "tc_last_order",
} as const;
