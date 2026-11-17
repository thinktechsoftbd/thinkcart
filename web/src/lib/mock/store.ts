import "server-only";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { ApiError } from "../erp";
import type {
  AccountDashboard,
  Address,
  AddressUpsert,
  AreaOption,
  AuthResponse,
  Cart,
  CartItem,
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
} from "../types";
import { demoCustomer, products } from "./data";
import { mockRecommendations, toCard, variantById } from "./catalog";

// In-memory state for mock mode. Lives on globalThis so it survives hot reloads; resets on restart.

type MockCustomer = CustomerProfile & { id: number; passwordHash: string | null };
type MockOrder = OrderDetail & { customerId: number; cartId: string };

type State = {
  carts: Map<string, { lines: Map<number, number>; contact: { name?: string; phone?: string; address?: string } }>;
  customers: MockCustomer[];
  accessTokens: Map<string, number>;
  refreshTokens: Map<string, number>;
  otps: Map<string, { code: string; purpose: string; expiresAt: number }>;
  orders: MockOrder[];
  addresses: Map<number, Address[]>;
  wishlist: Map<number, Set<number>>;
  reviews: Map<string, Review[]>;
  nextOrder: number;
};

const g = globalThis as unknown as { __thinkcartMock?: State };

function hash(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 32).toString("hex")}`;
}

function verify(password: string, stored: string | null): boolean {
  if (!stored) return false;
  const [salt, digest] = stored.split(":");
  const candidate = scryptSync(password, salt, 32);
  return timingSafeEqual(candidate, Buffer.from(digest, "hex"));
}

function state(): State {
  if (!g.__thinkcartMock) {
    g.__thinkcartMock = {
      carts: new Map(),
      customers: [
        {
          id: 1,
          customerId: randomUUID(),
          fullName: demoCustomer.fullName,
          mobile: demoCustomer.mobile,
          email: demoCustomer.email,
          gender: null,
          dateOfBirth: null,
          registeredAt: new Date().toISOString(),
          passwordHash: hash(demoCustomer.password),
        },
      ],
      accessTokens: new Map(),
      refreshTokens: new Map(),
      otps: new Map(),
      orders: [],
      addresses: new Map(),
      wishlist: new Map(),
      reviews: new Map(),
      nextOrder: 100001,
    };
  }
  return g.__thinkcartMock;
}

// ---------------------------------------------------------------- locations & shipping

const zones = [
  { zoneId: 1, code: "inside_dhaka", name: "Inside Dhaka", minDeliveryDays: 1, maxDeliveryDays: 2 },
  { zoneId: 2, code: "dhaka_suburb", name: "Dhaka Suburbs", minDeliveryDays: 2, maxDeliveryDays: 3 },
  { zoneId: 3, code: "outside_dhaka", name: "Outside Dhaka", minDeliveryDays: 2, maxDeliveryDays: 5 },
];

const districtList: DistrictOption[] = [
  ["Dhaka", "Dhaka", 1],
  ["Gazipur", "Dhaka", 2],
  ["Narayanganj", "Dhaka", 2],
  ["Chattogram", "Chattogram", 3],
  ["Cumilla", "Chattogram", 3],
  ["Cox's Bazar", "Chattogram", 3],
  ["Sylhet", "Sylhet", 3],
  ["Rajshahi", "Rajshahi", 3],
  ["Bogura", "Rajshahi", 3],
  ["Khulna", "Khulna", 3],
  ["Jashore", "Khulna", 3],
  ["Barishal", "Barishal", 3],
  ["Rangpur", "Rangpur", 3],
  ["Dinajpur", "Rangpur", 3],
  ["Mymensingh", "Mymensingh", 3],
].map(([name, divisionName, zone], index) => ({
  districtId: index + 1,
  name: name as string,
  nameBn: null,
  divisionName: divisionName as string,
  shippingZoneId: zone as number,
}));

const dhakaAreas = ["Dhanmondi", "Gulshan", "Banani", "Mirpur", "Mohammadpur", "Uttara", "Badda", "Motijheel", "Old Dhaka", "Bashundhara", "Savar", "Keraniganj"];

function areasOf(districtId: number): AreaOption[] {
  if (districtId !== 1) return [{ areaId: districtId * 100 + 1, name: "Sadar", nameBn: null, shippingZoneId: null }];
  return dhakaAreas.map((name, index) => ({
    areaId: 100 + index,
    name,
    nameBn: null,
    shippingZoneId: name === "Savar" || name === "Keraniganj" ? 2 : null,
  }));
}

function zoneFor(districtId: number, areaId?: number) {
  const district = districtList.find((d) => d.districtId === districtId);
  if (!district) throw new ApiError(400, "Please choose a valid district.");
  const area = areaId ? areasOf(districtId).find((a) => a.areaId === areaId) : undefined;
  const zoneId = area?.shippingZoneId ?? district.shippingZoneId ?? 3;
  return zones.find((z) => z.zoneId === zoneId)!;
}

function shippingFee(zoneCode: string, weightG: number, subtotal: number): number {
  if (subtotal >= 3000) return 0;
  const bands: Record<string, [number, number, number]> = {
    inside_dhaka: [60, 80, 120],
    dhaka_suburb: [100, 120, 160],
    outside_dhaka: [120, 150, 200],
  };
  const [light, medium, heavy] = bands[zoneCode];
  return weightG <= 1000 ? light : weightG <= 3000 ? medium : heavy;
}

// ---------------------------------------------------------------- cart

function cartOf(cartId: string) {
  const cart = state().carts.get(cartId);
  if (!cart) throw new ApiError(404, "Cart not found.");
  return cart;
}

function lineOf(variantId: number, quantity: number): CartItem | null {
  const hit = variantById(variantId);
  if (!hit) return null;
  const { product, variant } = hit;
  return {
    variantId,
    productId: product.id,
    slug: product.slug,
    name: product.name,
    variantTitle: variant.title,
    imageUrl: `/art/${product.art}.svg`,
    unitPrice: variant.price,
    compareAtPrice: variant.compareAt && variant.compareAt > variant.price ? variant.compareAt : null,
    quantity,
    lineTotal: variant.price * quantity,
    availableQuantity: variant.stock,
    inStock: variant.stock > 0,
    maxOrderQty: 10,
  };
}

function view(cartId: string): Cart {
  const items = [...cartOf(cartId).lines.entries()]
    .map(([variantId, qty]) => lineOf(variantId, qty))
    .filter((line): line is CartItem => !!line);
  return {
    cartId,
    items,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
  };
}

export const mockStore = {
  async createCart(items: { variantId: number; quantity: number }[] = []): Promise<Cart> {
    const cartId = randomUUID();
    state().carts.set(cartId, { lines: new Map(), contact: {} });
    for (const item of items) await this.setCartItem(cartId, item.variantId, item.quantity);
    return view(cartId);
  },
  async getCart(cartId: string): Promise<Cart> {
    return view(cartId);
  },
  async setCartItem(cartId: string, variantId: number, quantity: number): Promise<Cart> {
    const cart = cartOf(cartId);
    const hit = variantById(variantId);
    if (!hit) throw new ApiError(400, "This product is no longer available.");
    if (quantity <= 0) cart.lines.delete(variantId);
    else {
      if (hit.variant.stock <= 0) throw new ApiError(409, `${hit.product.name} is out of stock.`);
      cart.lines.set(variantId, Math.min(quantity, 10, hit.variant.stock));
    }
    return view(cartId);
  },
  async removeCartItem(cartId: string, variantId: number): Promise<Cart> {
    cartOf(cartId).lines.delete(variantId);
    return view(cartId);
  },
  async setContact(cartId: string, contact: { name?: string; phone?: string; address?: string }): Promise<void> {
    Object.assign(cartOf(cartId).contact, contact);
  },
  async recommendations(cartId: string, limit = 8): Promise<ProductCard[]> {
    return mockRecommendations([...cartOf(cartId).lines.keys()], limit);
  },

  // ------------------------------------------------------------ checkout
  async checkoutOptions(): Promise<CheckoutOptions> {
    return {
      paymentMethods: [
        { code: "cod", name: "Cash on Delivery", methodType: "cod" },
        { code: "bkash", name: "bKash", methodType: "mobile_wallet" },
        { code: "nagad", name: "Nagad", methodType: "mobile_wallet" },
      ],
      shippingZones: zones,
      defaultZoneCode: "outside_dhaka",
    };
  },
  async districts(): Promise<DistrictOption[]> {
    return districtList;
  },
  async areas(districtId: number): Promise<AreaOption[]> {
    return areasOf(districtId);
  },
  async quote(cartId: string, districtId: number, areaId?: number, couponCode?: string): Promise<CheckoutQuote> {
    const cart = view(cartId);
    const zone = zoneFor(districtId, areaId);
    const weight = cart.items.reduce((sum, i) => sum + (variantById(i.variantId)?.variant.weightG ?? 0) * i.quantity, 0);
    let couponDiscount = 0;
    let couponMessage: string | null = null;
    const code = couponCode?.trim().toUpperCase() || null;
    if (code === "WELCOME100") {
      if (cart.subtotal >= 1000) couponDiscount = 100;
      else couponMessage = "WELCOME100 needs an order of at least ৳1,000.";
    } else if (code) couponMessage = "This coupon code isn't valid.";
    const fee = shippingFee(zone.code, weight, cart.subtotal);
    return {
      items: cart.items,
      subtotal: cart.subtotal,
      couponCode: couponDiscount > 0 ? code : null,
      couponDiscount,
      couponMessage,
      shippingZone: { zoneId: zone.zoneId, code: zone.code, name: zone.name },
      shippingFee: fee,
      totalWeightG: weight,
      grandTotal: cart.subtotal - couponDiscount + fee,
    };
  },
  async placeOrder(request: PlaceOrderRequest, customerToken?: string | null): Promise<OrderPlaced> {
    const s = state();
    const quote = await this.quote(request.cartId, request.districtId, request.areaId, request.couponCode);
    if (quote.items.length === 0) throw new ApiError(400, "Your cart is empty.");
    const out = quote.items.find((i) => !i.inStock);
    if (out) throw new ApiError(409, `${out.name} is out of stock.`);

    let customer = customerToken ? customerByToken(customerToken) : null;
    customer ??= s.customers.find((c) => c.mobile === request.phone) ?? null;
    if (!customer) {
      customer = {
        id: s.customers.length + 1,
        customerId: randomUUID(),
        fullName: request.customerName,
        mobile: request.phone,
        email: request.email ?? null,
        gender: null,
        dateOfBirth: null,
        registeredAt: null,
        passwordHash: null,
      };
      s.customers.push(customer);
    }

    const district = districtList.find((d) => d.districtId === request.districtId)!;
    const area = request.areaId ? areasOf(request.districtId).find((a) => a.areaId === request.areaId) : null;
    const orderNumber = `TC${s.nextOrder++}`;
    const now = new Date().toISOString();
    const order: MockOrder = {
      orderNumber,
      placedAt: now,
      status: "pending",
      paymentStatus: "unpaid",
      paymentMethodCode: request.paymentMethodCode,
      itemCount: quote.items.reduce((sum, i) => sum + i.quantity, 0),
      grandTotal: quote.grandTotal,
      items: quote.items.map((i) => ({
        productName: i.name,
        variantTitle: i.variantTitle,
        sku: variantById(i.variantId)?.variant.sku ?? "",
        slug: i.slug,
        imageUrl: i.imageUrl,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
      })),
      subtotal: quote.subtotal,
      couponDiscount: quote.couponDiscount,
      manualDiscount: 0,
      shippingFee: quote.shippingFee,
      paidAmount: 0,
      shipping: {
        name: request.customerName,
        phone: request.phone,
        address: request.address,
        districtName: district.name,
        areaName: area?.name ?? null,
      },
      timeline: [{ status: "pending", at: now, note: "Order placed" }],
      shipments: [],
      customerId: customer.id,
      cartId: request.cartId,
    };
    s.orders.unshift(order);
    s.carts.delete(request.cartId);
    return { orderNumber, objectId: randomUUID(), status: "pending", paymentMethodCode: request.paymentMethodCode, grandTotal: quote.grandTotal };
  },
  async trackOrder(orderNumber: string, phone: string): Promise<OrderDetail> {
    const order = state().orders.find((o) => o.orderNumber === orderNumber.trim().toUpperCase() && o.shipping.phone === phone);
    if (!order) throw new ApiError(404, "No order matches that number and phone.");
    return strip(order);
  },

  // ------------------------------------------------------------ reviews
  async addReview(slug: string, review: ReviewCreate): Promise<Review> {
    if (!products.some((p) => p.slug === slug)) throw new ApiError(404, "Product not found.");
    const created: Review = {
      reviewId: randomUUID(),
      reviewerName: review.reviewerName,
      rating: review.rating,
      isRecommended: review.isRecommended ?? null,
      comment: review.comment,
      images: review.imageUrls ?? [],
      isVerifiedPurchase: false,
      createdAt: new Date().toISOString(),
    };
    const list = state().reviews.get(slug) ?? [];
    list.push(created);
    state().reviews.set(slug, list);
    return created;
  },

  // ------------------------------------------------------------ auth
  async register(input: { fullName: string; mobile: string; email?: string; password: string; otpCode?: string }): Promise<AuthResponse> {
    const s = state();
    const existing = s.customers.find((c) => c.mobile === input.mobile);
    if (existing?.passwordHash) throw new ApiError(409, "An account with this mobile number already exists. Please sign in.");
    if (input.email && s.customers.some((c) => c.email?.toLowerCase() === input.email!.toLowerCase() && c !== existing))
      throw new ApiError(409, "This email is already used by another account.");
    if (existing && !consumeOtp(input.mobile, "register", input.otpCode))
      throw new ApiError(400, "This number has earlier orders. Verify it with the OTP we send to claim the account.");
    const customer: MockCustomer = existing ?? {
      id: s.customers.length + 1,
      customerId: randomUUID(),
      fullName: input.fullName,
      mobile: input.mobile,
      email: null,
      gender: null,
      dateOfBirth: null,
      registeredAt: null,
      passwordHash: null,
    };
    customer.fullName = input.fullName;
    customer.email = input.email ?? customer.email;
    customer.passwordHash = hash(input.password);
    customer.registeredAt = new Date().toISOString();
    if (!existing) s.customers.push(customer);
    return issue(customer);
  },
  async login(login: string, password: string): Promise<AuthResponse> {
    const key = login.trim().toLowerCase();
    const customer = state().customers.find((c) => c.mobile === key || c.email?.toLowerCase() === key);
    if (!customer || !verify(password, customer.passwordHash)) throw new ApiError(401, "Wrong mobile number, email or password.");
    return issue(customer);
  },
  async requestOtp(mobile: string, purpose: string): Promise<{ expiresInSeconds: number }> {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    state().otps.set(mobile, { code, purpose, expiresAt: Date.now() + 5 * 60_000 });
    console.info(`[thinkcart mock] OTP for ${mobile} (${purpose}): ${code}`);
    return { expiresInSeconds: 300 };
  },
  async otpLogin(mobile: string, code: string): Promise<AuthResponse> {
    if (!consumeOtp(mobile, "login", code)) throw new ApiError(400, "The code is wrong or has expired.");
    const customer = state().customers.find((c) => c.mobile === mobile);
    if (!customer) throw new ApiError(404, "No account uses this number yet. Please register.");
    return issue(customer);
  },
  async resetPassword(mobile: string, code: string, newPassword: string): Promise<void> {
    if (!consumeOtp(mobile, "reset_password", code)) throw new ApiError(400, "The code is wrong or has expired.");
    const customer = state().customers.find((c) => c.mobile === mobile);
    if (!customer) throw new ApiError(404, "No account uses this number.");
    customer.passwordHash = hash(newPassword);
  },
  async refresh(refreshToken: string): Promise<AuthResponse> {
    const s = state();
    const id = s.refreshTokens.get(refreshToken);
    const customer = s.customers.find((c) => c.id === id);
    if (!customer) throw new ApiError(401, "Your session has ended. Please sign in again.");
    s.refreshTokens.delete(refreshToken);
    return issue(customer);
  },
  async logout(refreshToken: string): Promise<void> {
    state().refreshTokens.delete(refreshToken);
  },

  // ------------------------------------------------------------ account
  async dashboard(token: string): Promise<AccountDashboard> {
    const customer = requireCustomer(token);
    const orders = state().orders.filter((o) => o.customerId === customer.id);
    return {
      profile: profileOf(customer),
      stats: {
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => ["pending", "on_hold", "confirmed", "processing", "shipped"].includes(o.status)).length,
        deliveredOrders: orders.filter((o) => o.status === "delivered").length,
        cancelledOrders: orders.filter((o) => o.status === "cancelled").length,
        totalSpent: orders.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + o.grandTotal, 0),
        wishlistCount: state().wishlist.get(customer.id)?.size ?? 0,
      },
      recentOrders: orders.slice(0, 5).map(summary),
    };
  },
  async profile(token: string): Promise<CustomerProfile> {
    return profileOf(requireCustomer(token));
  },
  async updateProfile(token: string, input: { fullName: string; email?: string; gender?: CustomerProfile["gender"]; dateOfBirth?: string }): Promise<CustomerProfile> {
    const customer = requireCustomer(token);
    customer.fullName = input.fullName;
    customer.email = input.email || null;
    customer.gender = input.gender ?? null;
    customer.dateOfBirth = input.dateOfBirth || null;
    return profileOf(customer);
  },
  async changePassword(token: string, currentPassword: string, newPassword: string): Promise<void> {
    const customer = requireCustomer(token);
    if (!verify(currentPassword, customer.passwordHash)) throw new ApiError(400, "Your current password is wrong.");
    customer.passwordHash = hash(newPassword);
  },
  async orders(token: string, status?: string, limit = 10, offset = 0): Promise<Paged<OrderSummary>> {
    const customer = requireCustomer(token);
    const list = state().orders.filter((o) => o.customerId === customer.id && (!status || o.status === status));
    return { items: list.slice(offset, offset + limit).map(summary), totalCount: list.length, limit, offset };
  },
  async order(token: string, orderNumber: string): Promise<OrderDetail> {
    const customer = requireCustomer(token);
    const order = state().orders.find((o) => o.customerId === customer.id && o.orderNumber === orderNumber);
    if (!order) throw new ApiError(404, "Order not found.");
    return strip(order);
  },
  async addresses(token: string): Promise<Address[]> {
    return state().addresses.get(requireCustomer(token).id) ?? [];
  },
  async saveAddress(token: string, input: AddressUpsert, addressId?: string): Promise<Address> {
    const customer = requireCustomer(token);
    const list = state().addresses.get(customer.id) ?? [];
    const district = districtList.find((d) => d.districtId === input.districtId);
    if (!district) throw new ApiError(400, "Please choose a valid district.");
    const area = input.areaId ? areasOf(input.districtId).find((a) => a.areaId === input.areaId) : null;
    const address: Address = {
      addressId: addressId ?? randomUUID(),
      label: input.label ?? null,
      recipientName: input.recipientName,
      recipientPhone: input.recipientPhone,
      districtId: district.districtId,
      districtName: district.name,
      areaId: area?.areaId ?? null,
      areaName: area?.name ?? null,
      addressLine1: input.addressLine1,
      addressLine2: input.addressLine2 ?? null,
      landmark: input.landmark ?? null,
      isDefault: input.isDefault ?? list.length === 0,
    };
    if (addressId && !list.some((a) => a.addressId === addressId)) throw new ApiError(404, "Address not found.");
    const next = addressId ? list.map((a) => (a.addressId === addressId ? address : a)) : [...list, address];
    state().addresses.set(
      customer.id,
      address.isDefault ? next.map((a) => ({ ...a, isDefault: a.addressId === address.addressId })) : next,
    );
    return address;
  },
  async deleteAddress(token: string, addressId: string): Promise<void> {
    const customer = requireCustomer(token);
    state().addresses.set(customer.id, (state().addresses.get(customer.id) ?? []).filter((a) => a.addressId !== addressId));
  },
  async wishlist(token: string): Promise<ProductCard[]> {
    const ids = state().wishlist.get(requireCustomer(token).id) ?? new Set();
    return products.filter((p) => ids.has(p.id)).map(toCard);
  },
  async setWishlist(token: string, productId: number, on: boolean): Promise<void> {
    const customer = requireCustomer(token);
    const set = state().wishlist.get(customer.id) ?? new Set<number>();
    if (on) set.add(productId);
    else set.delete(productId);
    state().wishlist.set(customer.id, set);
  },
};

function consumeOtp(mobile: string, purpose: string, code?: string): boolean {
  const entry = state().otps.get(mobile);
  if (!code || !entry || entry.purpose !== purpose || entry.expiresAt < Date.now() || entry.code !== code.trim()) return false;
  state().otps.delete(mobile);
  return true;
}

function customerByToken(token: string): MockCustomer | null {
  const id = state().accessTokens.get(token);
  return state().customers.find((c) => c.id === id) ?? null;
}

function requireCustomer(token: string): MockCustomer {
  const customer = customerByToken(token);
  if (!customer) throw new ApiError(401, "Please sign in.");
  return customer;
}

function profileOf(c: MockCustomer): CustomerProfile {
  return {
    customerId: c.customerId,
    fullName: c.fullName,
    mobile: c.mobile,
    email: c.email,
    gender: c.gender,
    dateOfBirth: c.dateOfBirth,
    registeredAt: c.registeredAt,
  };
}

function issue(customer: MockCustomer): AuthResponse {
  const s = state();
  const accessToken = randomBytes(24).toString("hex");
  const refreshToken = randomBytes(32).toString("hex");
  s.accessTokens.set(accessToken, customer.id);
  s.refreshTokens.set(refreshToken, customer.id);
  return {
    accessToken,
    expiresIn: 30 * 24 * 3600,
    refreshToken,
    refreshTokenExpiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
    customer: profileOf(customer),
  };
}

function summary(o: MockOrder): OrderSummary {
  return {
    orderNumber: o.orderNumber,
    placedAt: o.placedAt,
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethodCode: o.paymentMethodCode,
    itemCount: o.itemCount,
    grandTotal: o.grandTotal,
  };
}

function strip(o: MockOrder): OrderDetail {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- drop the mock-only fields
  const { customerId, cartId, ...detail } = o;
  return detail;
}
