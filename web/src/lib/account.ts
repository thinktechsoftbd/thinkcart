import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "./erp";
import { getCustomerToken } from "./session";

/**
 * Runs an account read with the signed-in customer's token. No token → sign in; a token the API
 * rejects → clear it and sign in again.
 */
export async function withCustomer<T>(next: string, load: (token: string) => Promise<T>): Promise<T> {
  const token = await getCustomerToken();
  if (!token) redirect(`/login?next=${encodeURIComponent(next)}`);
  try {
    return await load(token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(`/api/auth/expired?next=${encodeURIComponent(next)}`);
    throw error;
  }
}
