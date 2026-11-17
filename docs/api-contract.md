# ThinkCart Storefront API — contract (v1)

Implemented in the ThinkTech ERP API as the **ThinkCart** area
(`ThinkTechErpAPI/Areas/ThinkCart`). Consumed by the Next.js storefront in `web/`.

Base path: **`/api/thinkcart`**. JSON is camelCase. Money is a JSON number in BDT. Dates are ISO-8601 UTC.
Errors use the ERP shape `{ "error": "message" }` with 400 (validation), 401, 404, 409 (conflict).

## Authentication

| Caller | How | Used for |
|---|---|---|
| **Storefront server** (Next.js) | Integration client (`security_organization_client`) with scope **`thinkcart.storefront`**. `POST /api/security/integration/token` → bearer token (audience `ThinkTechErp.Integration`). | Catalogue, cart, checkout, guest tracking, auth endpoints. The client's organization (`org_object_id`) scopes every ERP table (product, category, brand, supplier, warehouse, stock). |
| **Signed-in customer** | Customer JWT from `/auth/*` (scheme `ThinkCartCustomer`, audience `ThinkCart.Customer`, claims `sub` = supplier_id, `org` = organization_id, `cid` = supplier object_id, `jti`). 60 min access token + 30 day rotating refresh token. | `/account/*`. Also accepted everywhere the storefront token is (cart, checkout) so orders link to the customer. |

The browser never sees either secret: Next.js keeps the integration token in server memory and the
customer tokens in httpOnly cookies, and calls this API server-to-server.

Policy names: `ThinkCartPolicies.Storefront` (integration token with `thinkcart.storefront` **or** customer token),
`ThinkCartPolicies.Customer` (customer token only).

## Shared shapes

```ts
type Paged<T> = { items: T[]; totalCount: number; limit: number; offset: number };

type Badge = { name: string; slug: string; color: string | null };

type ProductCard = {
  productId: number;            // listing product (product.product_id with no parent, or the parent of sizes)
  slug: string;
  name: string;
  nameLocal: string | null;
  imageUrl: string | null;
  brandName: string | null;
  defaultVariantId: number;     // product_variant.id
  variantTitle: string;         // "1kg"
  variantCount: number;
  price: number;                // effective price of the default size (campaign price if a campaign is live)
  compareAtPrice: number | null;// strike-through, only when > price
  discountPercent: number | null; // round((compareAt - price) / compareAt * 100)
  inStock: boolean;
  badges: Badge[];
  averageRating: number | null;
  reviewCount: number;
};

type Category = {
  categoryId: number; parentId: number | null; slug: string; name: string; nameLocal: string | null;
  imageUrl: string | null; iconUrl: string | null; isFeatured: boolean; children: Category[];
};

type Brand = { brandId: number; slug: string; name: string; logoUrl: string | null; isFeatured: boolean };

type Banner = { bannerId: number; title: string | null; imageUrl: string; mobileImageUrl: string | null;
                linkUrl: string | null; placement: "home_hero" | "home_middle" | "category_top" | "popup" };

type Testimonial = { name: string; designation: string | null; message: string; photoUrl: string | null };

type Collection = { collectionId: number; slug: string; name: string; description: string | null;
                    imageUrl: string | null; products: ProductCard[] };
```

Pricing rule (server side): effective price = `campaign_item.sale_price` of an active campaign
(`is_active`, `now()` between `starts_at` and `ends_at`), else `product.sale_price` of the size.
`compareAtPrice` = `COALESCE(product_variant.compare_at_price, product.mrp)` when greater than the effective price.

Stock rule: `availableQuantity` = Σ `stock_balance.available_quantity` for the size's product in the organization.
`inStock` = `availableQuantity > 0` OR `product_variant.allow_backorder` OR `product.product_type <> 'Stock'`.

Only listings with `product.web_status = 'active'` and `product.is_active` and variants with
`product_variant.status = 'active'` are visible.

## Catalogue — policy `Storefront`

| Method | Path | Returns |
|---|---|---|
| GET | `/site` | `SiteInfo` |
| GET | `/home` | `HomePage` |
| GET | `/categories` | `Category[]` (tree, active only, ordered by sort_order) |
| GET | `/categories/{slug}` | `Category` |
| GET | `/brands` | `Brand[]` |
| GET | `/collections/{slug}?limit=24&offset=0` | `Collection` (products paged by limit/offset) |
| GET | `/products?search=&category=&brand=&tag=&sort=&minPrice=&maxPrice=&limit=24&offset=0` | `Paged<ProductCard>` — `category`/`brand`/`tag` are slugs; `category` includes sub-categories and `product_category`; `sort` = `featured` (default) \| `newest` \| `price_asc` \| `price_desc` \| `best_selling` \| `name` |
| GET | `/products/{slug}` | `ProductDetail` |
| GET | `/products/{slug}/related?limit=12` | `ProductCard[]` (product_relation 'related', then same category) |
| GET | `/products/{slug}/reviews?limit=10&offset=0` | `Paged<Review>` (approved only, newest first) |
| POST | `/products/{slug}/reviews` | 201 `Review` (status pending) — body `ReviewCreate` |
| GET | `/search/suggest?q=` | `ProductCard[]` (max 8) |
| GET | `/pages/{slug}` | `Page` |
| POST | `/events` | 202 — body `{ sessionId?: string, events: AnalyticsEventInput[] }` (max 50) |

```ts
type SiteInfo = {
  name: string; hotline: string | null; whatsapp: string | null; email: string | null; address: string | null;
  social: { facebook: string | null; instagram: string | null; youtube: string | null; tiktok: string | null };
  guestCheckout: boolean; otpRequired: boolean;
};   // from site_setting keys 'store' and 'checkout'

type HomePage = {
  heroBanners: Banner[];        // placement home_hero, active, within starts/ends
  sideBanners: Banner[];        // placement home_middle
  featuredCategories: Category[];   // category.is_featured (no children needed)
  topSelling: ProductCard[];    // best sellers by delivered+booked units, last 90 days (fallback: is_featured)
  featuredBrands: Brand[];
  collections: Collection[];    // collection.show_on_home, sort_order, max 10 products each
  testimonials: Testimonial[];
};

type ProductVariant = {
  variantId: number; productId: number; sku: string; title: string;
  packSize: number | null; packUnit: string | null; weightG: number;
  price: number; compareAtPrice: number | null; discountPercent: number | null;
  inStock: boolean; availableQuantity: number; minOrderQty: number; maxOrderQty: number | null;
  isDefault: boolean; imageUrl: string | null;
};

type ProductDetail = {
  productId: number; objectId: string; slug: string; name: string; nameLocal: string | null;
  shortDescription: string | null; description: string | null; videoUrl: string | null;
  countryOfOrigin: string | null; metaTitle: string | null; metaDescription: string | null;
  brand: Brand | null;
  category: { categoryId: number; slug: string; name: string } | null;
  breadcrumbs: { name: string; slug: string }[];   // root → leaf category
  images: { url: string; altText: string | null; variantId: number | null }[];
  variants: ProductVariant[];                     // sort_order; at least one
  badges: Badge[];
  rating: { average: number | null; count: number; recommendedCount: number;
            stars: { rating: 1 | 2 | 3 | 4 | 5; count: number }[] };
  frequentlyBoughtTogether: ProductCard[];       // product_relation 'frequently_bought_together'
};

type Review = { reviewId: string; reviewerName: string; rating: number; isRecommended: boolean | null;
                comment: string | null; images: string[]; isVerifiedPurchase: boolean; createdAt: string };

type ReviewCreate = { reviewerName: string; reviewerEmail?: string; rating: number; isRecommended?: boolean;
                      comment: string; imageUrls?: string[] /* max 3 */ };

type Page = { slug: string; title: string; content: string; metaTitle: string | null; metaDescription: string | null };

type AnalyticsEventInput = { eventName: string; productId?: number; variantId?: number; categoryId?: number;
                             orderNumber?: string; searchQuery?: string; quantity?: number; value?: number;
                             pageUrl?: string; occurredAt?: string };
```

## Cart & checkout — policy `Storefront`

Carts are addressed by `cart.object_id` (uuid), which the storefront keeps in a cookie.

| Method | Path | Returns |
|---|---|---|
| POST | `/carts` | 201 `Cart` — body `{ items?: { variantId, quantity }[] }` |
| GET | `/carts/{cartId}` | `Cart` (404 when missing or converted) |
| PUT | `/carts/{cartId}/items` | `Cart` — body `{ variantId, quantity }`; quantity 0 removes; clamps to min/max order qty; 409 when out of stock |
| DELETE | `/carts/{cartId}/items/{variantId}` | `Cart` |
| PUT | `/carts/{cartId}/contact` | 204 — body `{ name?, phone?, address? }` (incomplete-order capture; sets checkout_started_at once) |
| GET | `/carts/{cartId}/recommendations?limit=8` | `ProductCard[]` ("You May Also Like": FBT + related of cart items, excluding items already in the cart) |
| GET | `/checkout/options` | `CheckoutOptions` |
| GET | `/locations/districts` | `DistrictOption[]` (active) |
| GET | `/locations/districts/{districtId}/areas` | `AreaOption[]` (active) |
| POST | `/checkout/quote` | `CheckoutQuote` — body `{ cartId, districtId, areaId?, couponCode? }` |
| POST | `/checkout/orders` | 201 `OrderPlaced` — body `PlaceOrderRequest` |
| GET | `/orders/track?orderNumber=&phone=` | `OrderDetail` (phone must match shipping_phone; 404 otherwise) |

```ts
type CartItem = {
  variantId: number; productId: number; slug: string; name: string; variantTitle: string;
  imageUrl: string | null; unitPrice: number; compareAtPrice: number | null; quantity: number;
  lineTotal: number; availableQuantity: number; inStock: boolean; maxOrderQty: number | null;
};
type Cart = { cartId: string; items: CartItem[]; itemCount: number /* Σ qty */; subtotal: number };

type CheckoutOptions = {
  paymentMethods: { code: string; name: string; methodType: "cod" | "mobile_wallet" | "card_gateway" | "bank" }[];
  shippingZones: { zoneId: number; code: string; name: string; minDeliveryDays: number | null; maxDeliveryDays: number | null }[];
  defaultZoneCode: string;          // site_setting.shipping.default_zone_code
};
type DistrictOption = { districtId: number; name: string; nameBn: string | null; divisionName: string; shippingZoneId: number | null };
type AreaOption = { areaId: number; name: string; nameBn: string | null; shippingZoneId: number | null };

type CheckoutQuote = {
  items: CartItem[]; subtotal: number;
  couponCode: string | null; couponDiscount: number; couponMessage: string | null;  // why a coupon was rejected
  shippingZone: { zoneId: number; code: string; name: string };
  shippingFee: number; totalWeightG: number; grandTotal: number;
};

type PlaceOrderRequest = {
  cartId: string; customerName: string; phone: string /* 01XXXXXXXXX */; email?: string;
  districtId: number; areaId?: number; address: string; note?: string;
  paymentMethodCode: string; couponCode?: string;
};
type OrderPlaced = { orderNumber: string; objectId: string; status: string; paymentMethodCode: string; grandTotal: number };
```

Place-order rules: re-price every line server-side; reject out-of-stock lines (409); zone = area zone ??
district zone ?? default zone; shipping fee from `shipping_rate` weight band (free when subtotal ≥
`free_shipping_min_order`); validate the coupon again; customer = the signed-in customer, else find or create a
`supplier` row by mobile in the organization (`is_customer = true`, `is_supplier = false`,
`supplier_code = 'WEB-' || mobile`); save the address to `supplier_address` when new; write `ecom_order`,
`ecom_order_item` (snapshots, `coupon_discount_share` pro-rata, `unit_cost` from stock average cost),
`ecom_order_status_history` (`pending`), mark the cart `converted` — all in one transaction.

## Customer auth — policy `Storefront`

| Method | Path | Returns |
|---|---|---|
| POST | `/auth/register` | 201 `AuthResponse` — body `{ fullName, mobile, email?, password, otpCode? }` |
| POST | `/auth/login` | `AuthResponse` — body `{ login /* mobile or email */, password }` |
| POST | `/auth/otp/request` | 202 `{ expiresInSeconds }` — body `{ mobile, purpose: "login" \| "register" \| "reset_password" }` |
| POST | `/auth/otp/login` | `AuthResponse` — body `{ mobile, code }` |
| POST | `/auth/password/reset` | 204 — body `{ mobile, code, newPassword }` |
| POST | `/auth/refresh` | `AuthResponse` — body `{ refreshToken }` (rotates) |
| POST | `/auth/logout` | 204 — body `{ refreshToken }` |

Registering a mobile that already belongs to a **guest** customer (no password) requires a valid `register` OTP,
so nobody can claim someone else's order history. Passwords: 6–128 characters, bcrypt.

```ts
type CustomerProfile = { customerId: string /* supplier object_id */; fullName: string; mobile: string;
                         email: string | null; gender: "male" | "female" | "other" | null;
                         dateOfBirth: string | null; registeredAt: string | null };
type AuthResponse = { accessToken: string; expiresIn: number; refreshToken: string;
                      refreshTokenExpiresAt: string; customer: CustomerProfile };
```

## Customer account — policy `Customer`

| Method | Path | Returns |
|---|---|---|
| GET | `/account/dashboard` | `AccountDashboard` |
| GET | `/account/profile` | `CustomerProfile` |
| PUT | `/account/profile` | `CustomerProfile` — body `{ fullName, email?, gender?, dateOfBirth? }` |
| PUT | `/account/password` | 204 — body `{ currentPassword, newPassword }` |
| GET | `/account/orders?status=&limit=10&offset=0` | `Paged<OrderSummary>` |
| GET | `/account/orders/{orderNumber}` | `OrderDetail` |
| GET | `/account/addresses` | `Address[]` |
| POST | `/account/addresses` | 201 `Address` |
| PUT | `/account/addresses/{addressId}` | `Address` |
| DELETE | `/account/addresses/{addressId}` | 204 |
| GET | `/account/wishlist` | `ProductCard[]` |
| PUT | `/account/wishlist/{productId}` | 204 |
| DELETE | `/account/wishlist/{productId}` | 204 |

```ts
type OrderSummary = { orderNumber: string; placedAt: string; status: string; paymentStatus: string;
                      paymentMethodCode: string; itemCount: number; grandTotal: number };
type OrderDetail = OrderSummary & {
  items: { productName: string; variantTitle: string; sku: string; slug: string | null; imageUrl: string | null;
           quantity: number; unitPrice: number; lineTotal: number }[];
  subtotal: number; couponDiscount: number; manualDiscount: number; shippingFee: number; paidAmount: number;
  shipping: { name: string; phone: string; address: string; districtName: string; areaName: string | null };
  timeline: { status: string; at: string; note: string | null }[];
  shipments: { courierName: string; trackingCode: string | null; status: string; trackingUrl: string | null }[];
};
type AccountDashboard = {
  profile: CustomerProfile;
  stats: { totalOrders: number; pendingOrders: number; deliveredOrders: number; cancelledOrders: number;
           totalSpent: number; wishlistCount: number };
  recentOrders: OrderSummary[];     // latest 5
};
type Address = { addressId: string /* object_id */; label: string | null; recipientName: string; recipientPhone: string;
                 districtId: number; districtName: string; areaId: number | null; areaName: string | null;
                 addressLine1: string; addressLine2: string | null; landmark: string | null; isDefault: boolean };
type AddressUpsert = { label?: string; recipientName: string; recipientPhone: string; districtId: number; areaId?: number;
                       addressLine1: string; addressLine2?: string; landmark?: string; isDefault?: boolean };
```

## Not in v1 (next)

Back-office endpoints for the ERP admin (web fields on products, banners, collections, coupons, campaigns,
order processing, courier booking, review moderation), online payment gateways (bKash, SSLCommerz), and an SMS
gateway for OTP delivery.
