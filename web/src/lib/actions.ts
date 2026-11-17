"use server";

import { redirect } from "next/navigation";
import { ApiError } from "./erp";
import { normalizeMobile } from "./format";
import {
  clearAuthCookies,
  clearCartId,
  getCartId,
  getClientIp,
  getCustomerToken,
  getRefreshToken,
  setAuthCookies,
  setCartId,
  setLastOrder,
} from "./session";
import { store } from "./store";
import type {
  ActionResult,
  Address,
  AddressUpsert,
  AreaOption,
  Cart,
  CheckoutQuote,
  CustomerProfile,
  OrderDetail,
  PlaceOrderRequest,
  ProductCard,
  ReviewCreate,
} from "./types";

function fail(error: unknown): { ok: false; error: string; code?: string } {
  if (error instanceof ApiError) {
    const otp = error.status === 400 && /otp|code/i.test(error.message);
    return { ok: false, error: error.message, code: otp ? "otp_required" : String(error.status) };
  }
  console.error("[thinkcart] action failed:", error);
  return { ok: false, error: "Something went wrong. Please try again." };
}

const safeNext = (next?: string) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/home");

// ---------------------------------------------------------------- cart

async function currentCart(): Promise<Cart | null> {
  const cartId = await getCartId();
  if (!cartId) return null;
  try {
    return await store.getCart(cartId, await getCustomerToken());
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      await clearCartId();
      return null;
    }
    throw error;
  }
}

export async function getCartAction(): Promise<Cart | null> {
  try {
    return await currentCart();
  } catch {
    return null;
  }
}

export async function addToCartAction(variantId: number, quantity = 1): Promise<ActionResult<Cart>> {
  try {
    const token = await getCustomerToken();
    const cart = await currentCart();
    if (!cart) {
      const created = await store.createCart([{ variantId, quantity }], token);
      await setCartId(created.cartId);
      return { ok: true, data: created };
    }
    const existing = cart.items.find((i) => i.variantId === variantId)?.quantity ?? 0;
    return { ok: true, data: await store.setCartItem(cart.cartId, variantId, existing + quantity, token) };
  } catch (error) {
    return fail(error);
  }
}

export async function setCartQuantityAction(variantId: number, quantity: number): Promise<ActionResult<Cart>> {
  try {
    const cartId = await getCartId();
    if (!cartId) return { ok: false, error: "Your cart is empty." };
    return { ok: true, data: await store.setCartItem(cartId, variantId, quantity, await getCustomerToken()) };
  } catch (error) {
    return fail(error);
  }
}

export async function removeCartItemAction(variantId: number): Promise<ActionResult<Cart>> {
  try {
    const cartId = await getCartId();
    if (!cartId) return { ok: false, error: "Your cart is empty." };
    return { ok: true, data: await store.removeCartItem(cartId, variantId, await getCustomerToken()) };
  } catch (error) {
    return fail(error);
  }
}

export async function getRecommendationsAction(): Promise<ProductCard[]> {
  try {
    const cartId = await getCartId();
    return cartId ? await store.recommendations(cartId, await getCustomerToken()) : [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------- checkout

export async function getAreasAction(districtId: number): Promise<AreaOption[]> {
  try {
    return await store.areas(districtId);
  } catch {
    return [];
  }
}

export async function quoteAction(districtId: number, areaId?: number, couponCode?: string): Promise<ActionResult<CheckoutQuote>> {
  try {
    const cartId = await getCartId();
    if (!cartId) return { ok: false, error: "Your cart is empty." };
    return { ok: true, data: await store.quote({ cartId, districtId, areaId, couponCode: couponCode || undefined }, await getCustomerToken()) };
  } catch (error) {
    return fail(error);
  }
}

/** Saves what the shopper has typed so far, so the team can call if they don't finish. Best effort. */
export async function saveCheckoutContactAction(contact: { name?: string; phone?: string; address?: string }): Promise<void> {
  try {
    const cartId = await getCartId();
    if (cartId) await store.setCartContact(cartId, contact, await getCustomerToken());
  } catch {
    /* ignore */
  }
}

export async function placeOrderAction(input: Omit<PlaceOrderRequest, "cartId">): Promise<ActionResult<never>> {
  const phone = normalizeMobile(input.phone);
  if (!phone) return { ok: false, error: "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)." };
  if (!input.customerName.trim() || !input.address.trim()) return { ok: false, error: "Name and address are required." };

  let orderNumber: string;
  try {
    const cartId = await getCartId();
    if (!cartId) return { ok: false, error: "Your cart is empty." };
    const placed = await store.placeOrder(
      { ...input, phone, cartId, customerName: input.customerName.trim(), address: input.address.trim() },
      await getCustomerToken(),
    );
    orderNumber = placed.orderNumber;
    await clearCartId();
    await setLastOrder(orderNumber, phone);
  } catch (error) {
    return fail(error);
  }
  redirect("/order-success");
}

export async function trackOrderAction(orderNumber: string, phoneInput: string): Promise<ActionResult<OrderDetail>> {
  const phone = normalizeMobile(phoneInput);
  if (!phone || !orderNumber.trim()) return { ok: false, error: "Enter your order number and the phone number used for it." };
  try {
    return { ok: true, data: await store.trackOrder(orderNumber.trim(), phone) };
  } catch (error) {
    return fail(error);
  }
}

export async function submitReviewAction(slug: string, review: ReviewCreate): Promise<ActionResult<null>> {
  if (!review.reviewerName.trim() || !review.comment.trim() || review.rating < 1 || review.rating > 5)
    return { ok: false, error: "Please add your name, a rating and a comment." };
  try {
    await store.addReview(slug, review, await getCustomerToken());
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

// ---------------------------------------------------------------- auth

export async function loginAction(login: string, password: string, next?: string): Promise<ActionResult<never>> {
  const mobile = normalizeMobile(login);
  try {
    await setAuthCookies(await store.login(mobile ?? login.trim(), password, await getClientIp()));
  } catch (error) {
    return fail(error);
  }
  redirect(safeNext(next));
}

export async function requestOtpAction(mobileInput: string, purpose: "login" | "register" | "reset_password"): Promise<ActionResult<{ expiresInSeconds: number }>> {
  const mobile = normalizeMobile(mobileInput);
  if (!mobile) return { ok: false, error: "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)." };
  try {
    const result = await store.requestOtp(mobile, purpose, await getClientIp());
    return { ok: true, data: { expiresInSeconds: result?.expiresInSeconds ?? 300 } };
  } catch (error) {
    return fail(error);
  }
}

export async function otpLoginAction(mobileInput: string, code: string, next?: string): Promise<ActionResult<never>> {
  const mobile = normalizeMobile(mobileInput);
  if (!mobile) return { ok: false, error: "Enter a valid Bangladeshi mobile number." };
  try {
    await setAuthCookies(await store.otpLogin(mobile, code, await getClientIp()));
  } catch (error) {
    return fail(error);
  }
  redirect(safeNext(next));
}

export async function registerAction(input: {
  fullName: string;
  mobile: string;
  email?: string;
  password: string;
  otpCode?: string;
  next?: string;
}): Promise<ActionResult<never>> {
  const mobile = normalizeMobile(input.mobile);
  if (!mobile) return { ok: false, error: "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)." };
  if (!input.fullName.trim()) return { ok: false, error: "Please enter your name." };
  if (input.password.length < 6) return { ok: false, error: "Use at least 6 characters for your password." };
  try {
    const auth = await store.register({
      fullName: input.fullName.trim(),
      mobile,
      email: input.email?.trim() || undefined,
      password: input.password,
      otpCode: input.otpCode?.trim() || undefined,
    }, await getClientIp());
    await setAuthCookies(auth);
  } catch (error) {
    return fail(error);
  }
  redirect(safeNext(input.next));
}

export async function resetPasswordAction(mobileInput: string, code: string, newPassword: string): Promise<ActionResult<null>> {
  const mobile = normalizeMobile(mobileInput);
  if (!mobile) return { ok: false, error: "Enter a valid Bangladeshi mobile number." };
  if (newPassword.length < 6) return { ok: false, error: "Use at least 6 characters for your password." };
  try {
    await store.resetPassword(mobile, code, newPassword, await getClientIp());
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

export async function logoutAction(): Promise<void> {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    try {
      await store.logout(refreshToken, await getClientIp());
    } catch {
      /* the cookie goes either way */
    }
  }
  await clearAuthCookies();
  redirect("/");
}

// ---------------------------------------------------------------- account

async function customerToken(): Promise<string> {
  const token = await getCustomerToken();
  if (!token) redirect("/login?next=/home");
  return token;
}

async function account<T>(run: (token: string) => Promise<T>): Promise<ActionResult<T>> {
  const token = await customerToken();
  try {
    return { ok: true, data: await run(token) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await clearAuthCookies();
      redirect("/login?next=/home");
    }
    return fail(error);
  }
}

export async function updateProfileAction(input: {
  fullName: string;
  email?: string;
  gender?: CustomerProfile["gender"];
  dateOfBirth?: string;
}): Promise<ActionResult<CustomerProfile>> {
  if (!input.fullName.trim()) return { ok: false, error: "Please enter your name." };
  return account((token) =>
    store.updateProfile(token, {
      fullName: input.fullName.trim(),
      email: input.email?.trim() || undefined,
      gender: input.gender || null,
      dateOfBirth: input.dateOfBirth || undefined,
    }),
  );
}

export async function changePasswordAction(currentPassword: string, newPassword: string): Promise<ActionResult<void>> {
  if (newPassword.length < 6) return { ok: false, error: "Use at least 6 characters for your new password." };
  return account((token) => store.changePassword(token, currentPassword, newPassword));
}

export async function saveAddressAction(input: AddressUpsert, addressId?: string): Promise<ActionResult<Address>> {
  const phone = normalizeMobile(input.recipientPhone);
  if (!phone) return { ok: false, error: "Enter a valid mobile number for the recipient." };
  if (!input.recipientName.trim() || !input.addressLine1.trim() || !input.districtId)
    return { ok: false, error: "Name, district and address are required." };
  return account((token) => store.saveAddress(token, { ...input, recipientPhone: phone }, addressId));
}

export async function deleteAddressAction(addressId: string): Promise<ActionResult<void>> {
  return account((token) => store.deleteAddress(token, addressId));
}

export async function toggleWishlistAction(productId: number, on: boolean): Promise<ActionResult<void>> {
  const token = await getCustomerToken();
  if (!token) return { ok: false, error: "Sign in to save products to your wishlist.", code: "401" };
  try {
    await store.setWishlist(token, productId, on);
    return { ok: true, data: undefined };
  } catch (error) {
    return fail(error);
  }
}
