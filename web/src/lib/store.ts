import "server-only";
import { isMockMode } from "./config";
import { erp, query } from "./erp";
import { mockStore } from "./mock/store";
import type {
  AccountDashboard,
  Address,
  AddressUpsert,
  AreaOption,
  AuthResponse,
  Cart,
  CheckoutOptions,
  CheckoutQuote,
  CustomerProfile,
  DistrictOption,
  OrderDetail,
  OrderPlaced,
  OrderSummary,
  Paged,
  PlaceOrderRequest,
  ProductCard,
  Review,
  ReviewCreate,
} from "./types";

// Per-visitor reads and all writes: carts, checkout, customer auth and account. Never cached.
// Each call goes to the ERP API, or to the in-memory mock store when no API URL is configured.

type Token = string | null | undefined;
const enc = encodeURIComponent;

export const store = {
  // ------------------------------------------------------------ cart
  createCart: (items: { productId: number; quantity: number }[], token?: Token) =>
    isMockMode ? mockStore.createCart(items) : erp<Cart>("/carts", { method: "POST", body: { items }, customerToken: token }),

  getCart: (cartId: string, token?: Token) =>
    isMockMode ? mockStore.getCart(cartId) : erp<Cart>(`/carts/${enc(cartId)}`, { customerToken: token }),

  setCartItem: (cartId: string, productId: number, quantity: number, token?: Token) =>
    isMockMode
      ? mockStore.setCartItem(cartId, productId, quantity)
      : erp<Cart>(`/carts/${enc(cartId)}/items`, { method: "PUT", body: { productId, quantity }, customerToken: token }),

  removeCartItem: (cartId: string, productId: number, token?: Token) =>
    isMockMode
      ? mockStore.removeCartItem(cartId, productId)
      : erp<Cart>(`/carts/${enc(cartId)}/items/${productId}`, { method: "DELETE", customerToken: token }),

  setCartContact: (cartId: string, contact: { name?: string; phone?: string; address?: string }, token?: Token) =>
    isMockMode
      ? mockStore.setContact(cartId, contact)
      : erp<void>(`/carts/${enc(cartId)}/contact`, { method: "PUT", body: contact, customerToken: token }),

  recommendations: (cartId: string, token?: Token) =>
    isMockMode
      ? mockStore.recommendations(cartId)
      : erp<ProductCard[]>(`/carts/${enc(cartId)}/recommendations?limit=8`, { customerToken: token }),

  // ------------------------------------------------------------ checkout
  checkoutOptions: () => (isMockMode ? mockStore.checkoutOptions() : erp<CheckoutOptions>("/checkout/options")),

  districts: () => (isMockMode ? mockStore.districts() : erp<DistrictOption[]>("/locations/districts")),

  areas: (districtId: number) =>
    isMockMode ? mockStore.areas(districtId) : erp<AreaOption[]>(`/locations/districts/${districtId}/areas`),

  quote: (input: { cartId: string; districtId: number; areaId?: number; couponCode?: string }, token?: Token) =>
    isMockMode
      ? mockStore.quote(input.cartId, input.districtId, input.areaId, input.couponCode)
      : erp<CheckoutQuote>("/checkout/quote", { method: "POST", body: input, customerToken: token }),

  placeOrder: (request: PlaceOrderRequest, token?: Token) =>
    isMockMode
      ? mockStore.placeOrder(request, token)
      : erp<OrderPlaced>("/checkout/orders", { method: "POST", body: request, customerToken: token }),

  trackOrder: (orderNumber: string, phone: string) =>
    isMockMode
      ? mockStore.trackOrder(orderNumber, phone)
      : erp<OrderDetail>(`/orders/track${query({ orderNumber, phone })}`),

  addReview: (slug: string, review: ReviewCreate, token?: Token) =>
    isMockMode
      ? mockStore.addReview(slug, review)
      : erp<Review>(`/products/${enc(slug)}/reviews`, { method: "POST", body: review, customerToken: token }),

  // ------------------------------------------------------------ auth
  // `ip` is the shopper's IP, forwarded for the API's per-IP sign-in rate limit.
  register: (input: { fullName: string; mobile: string; email?: string; password: string; otpCode?: string }, ip?: string | null) =>
    isMockMode ? mockStore.register(input) : erp<AuthResponse>("/auth/register", { method: "POST", body: input, clientIp: ip }),

  login: (login: string, password: string, ip?: string | null) =>
    isMockMode
      ? mockStore.login(login, password)
      : erp<AuthResponse>("/auth/login", { method: "POST", body: { login, password }, clientIp: ip }),

  requestOtp: (mobile: string, purpose: "login" | "register" | "reset_password", ip?: string | null) =>
    isMockMode
      ? mockStore.requestOtp(mobile, purpose)
      : erp<{ expiresInSeconds: number } | undefined>("/auth/otp/request", { method: "POST", body: { mobile, purpose }, clientIp: ip }),

  otpLogin: (mobile: string, code: string, ip?: string | null) =>
    isMockMode
      ? mockStore.otpLogin(mobile, code)
      : erp<AuthResponse>("/auth/otp/login", { method: "POST", body: { mobile, code }, clientIp: ip }),

  resetPassword: (mobile: string, code: string, newPassword: string, ip?: string | null) =>
    isMockMode
      ? mockStore.resetPassword(mobile, code, newPassword)
      : erp<void>("/auth/password/reset", { method: "POST", body: { mobile, code, newPassword }, clientIp: ip }),

  refresh: (refreshToken: string, ip?: string | null) =>
    isMockMode
      ? mockStore.refresh(refreshToken)
      : erp<AuthResponse>("/auth/refresh", { method: "POST", body: { refreshToken }, clientIp: ip }),

  logout: (refreshToken: string, ip?: string | null) =>
    isMockMode ? mockStore.logout(refreshToken) : erp<void>("/auth/logout", { method: "POST", body: { refreshToken }, clientIp: ip }),

  // ------------------------------------------------------------ account (customer token required)
  dashboard: (token: string) =>
    isMockMode ? mockStore.dashboard(token) : erp<AccountDashboard>("/account/dashboard", { customerToken: token, requireCustomer: true }),

  profile: (token: string) =>
    isMockMode ? mockStore.profile(token) : erp<CustomerProfile>("/account/profile", { customerToken: token, requireCustomer: true }),

  updateProfile: (token: string, input: { fullName: string; email?: string; gender?: CustomerProfile["gender"]; dateOfBirth?: string }) =>
    isMockMode
      ? mockStore.updateProfile(token, input)
      : erp<CustomerProfile>("/account/profile", { method: "PUT", body: input, customerToken: token, requireCustomer: true }),

  changePassword: (token: string, currentPassword: string, newPassword: string) =>
    isMockMode
      ? mockStore.changePassword(token, currentPassword, newPassword)
      : erp<void>("/account/password", { method: "PUT", body: { currentPassword, newPassword }, customerToken: token, requireCustomer: true }),

  orders: (token: string, status?: string, limit = 10, offset = 0) =>
    isMockMode
      ? mockStore.orders(token, status, limit, offset)
      : erp<Paged<OrderSummary>>(`/account/orders${query({ status, limit, offset })}`, { customerToken: token, requireCustomer: true }),

  order: (token: string, orderNumber: string) =>
    isMockMode
      ? mockStore.order(token, orderNumber)
      : erp<OrderDetail>(`/account/orders/${enc(orderNumber)}`, { customerToken: token, requireCustomer: true }),

  addresses: (token: string) =>
    isMockMode ? mockStore.addresses(token) : erp<Address[]>("/account/addresses", { customerToken: token, requireCustomer: true }),

  saveAddress: (token: string, input: AddressUpsert, addressId?: string) =>
    isMockMode
      ? mockStore.saveAddress(token, input, addressId)
      : erp<Address>(addressId ? `/account/addresses/${enc(addressId)}` : "/account/addresses", {
          method: addressId ? "PUT" : "POST",
          body: input,
          customerToken: token,
          requireCustomer: true,
        }),

  deleteAddress: (token: string, addressId: string) =>
    isMockMode
      ? mockStore.deleteAddress(token, addressId)
      : erp<void>(`/account/addresses/${enc(addressId)}`, { method: "DELETE", customerToken: token, requireCustomer: true }),

  wishlist: (token: string) =>
    isMockMode ? mockStore.wishlist(token) : erp<ProductCard[]>("/account/wishlist", { customerToken: token, requireCustomer: true }),

  setWishlist: (token: string, productId: number, on: boolean) =>
    isMockMode
      ? mockStore.setWishlist(token, productId, on)
      : erp<void>(`/account/wishlist/${productId}`, { method: on ? "PUT" : "DELETE", customerToken: token, requireCustomer: true }),
};
