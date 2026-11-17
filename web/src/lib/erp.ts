import "server-only";
import { io } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { config } from "./config";

/** An error response from the ERP API ({ error } body) or a network failure (status 0). */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type TokenState = { token: string; expiresAt: number } | null;
const globalForToken = globalThis as unknown as { __thinkcartIntegrationToken?: TokenState };

/** Integration-client token for the storefront, cached in server memory until shortly before it expires. */
async function integrationToken(forceRefresh = false): Promise<string> {
  // Reading the clock while prerendering is an error with Cache Components; io() defers this to request
  // time in dynamic code and is a no-op inside 'use cache' (the catalogue reads).
  await io();
  const cached = globalForToken.__thinkcartIntegrationToken;
  if (!forceRefresh && cached && cached.expiresAt > Date.now() + 30_000) return cached.token;

  const response = await fetch(`${config.apiUrl}/api/security/integration/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clientId: config.clientId, clientSecret: config.clientSecret }),
    cache: "no-store",
  });
  if (!response.ok) throw new ApiError(response.status, "The storefront could not sign in to the ThinkCart API.");

  const body = (await response.json()) as { accessToken: string; expiresIn: number };
  globalForToken.__thinkcartIntegrationToken = {
    token: body.accessToken,
    expiresAt: Date.now() + body.expiresIn * 1000,
  };
  return body.accessToken;
}

type ErpRequest = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Signed-in customer's access token; used instead of the storefront token when present. */
  customerToken?: string | null;
  /** Account endpoints accept only a customer token. */
  requireCustomer?: boolean;
  /**
   * The shopper's IP, sent as X-Forwarded-For so the API's per-IP sign-in rate limit counts shoppers, not
   * this server. The ERP trusts the header only from loopback, i.e. when the storefront runs on the same host.
   */
  clientIp?: string | null;
};

/** Calls /api/thinkcart{path} on the ERP API and returns the parsed JSON (undefined for 202/204). */
export async function erp<T>(path: string, request: ErpRequest = {}): Promise<T> {
  const { method = "GET", body, customerToken, requireCustomer, clientIp } = request;
  if (requireCustomer && !customerToken) throw new ApiError(401, "Please sign in.");

  const send = async (bearer: string) =>
    fetch(`${config.apiUrl}/api/thinkcart${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${bearer}`,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(clientIp ? { "X-Forwarded-For": clientIp } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });

  let response: Response;
  try {
    response = await send(customerToken ?? (await integrationToken()));
    if (response.status === 401) {
      // Storefront token expired early → fetch a new one. A rejected customer token on a non-account call
      // (expired, or signed out elsewhere) → carry on as a guest rather than failing the cart or checkout.
      if (!customerToken) response = await send(await integrationToken(true));
      else if (!requireCustomer) response = await send(await integrationToken());
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // Let Next.js's own control flow through (prerender interruptions, aborted fetches); only real
    // network failures become "not reachable".
    unstable_rethrow(error);
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiError(0, "The ThinkCart API is not reachable right now.");
  }

  if (!response.ok) {
    let message = response.statusText || "Request failed.";
    try {
      const problem = (await response.json()) as { error?: string; title?: string; errors?: Record<string, string[]> };
      message = problem.error ?? Object.values(problem.errors ?? {})[0]?.[0] ?? problem.title ?? message;
    } catch {
      /* not JSON */
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 202 || response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
