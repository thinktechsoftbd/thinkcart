# ThinkCart storefront (Next.js)

Customer-facing shop for ThinkCart, built on Next.js 16 (App Router, Cache Components) and Tailwind CSS 4.
Data comes from the **ThinkCart area of the ThinkTech ERP API** (`/api/thinkcart`, see
[`../docs/api-contract.md`](../docs/api-contract.md)).

## Run

```bash
npm install
npm run dev        # http://localhost:3000
```

With no `.env.local`, the app runs in **mock mode**: a built-in sample catalogue and an in-memory store
(carts, accounts, orders) that resets when the server restarts. Mock mode has a demo account:
mobile `01700000001`, password `demo1234`. OTP codes are printed in the dev-server console.

To use the ERP API, copy `.env.example` to `.env.local` and set `THINKCART_API_URL`, `THINKCART_CLIENT_ID`
and `THINKCART_CLIENT_SECRET` (an integration client with the `thinkcart.storefront` scope).

## Pages

| Route | Page |
|---|---|
| `/` | Home: hero banners, featured categories, top sellers, brands, collections, testimonials |
| `/products` | Listing with search, category, brand, tag, collection, sort, pagination |
| `/products/[slug]` | Product detail: gallery, sizes, add to cart / buy now / WhatsApp / call, frequently bought together, description, video, reviews, related |
| (drawer) | Cart drawer with quantity, remove, "You may also like", total, checkout |
| `/checkout` | Order review, shipping address (district → area), delivery charge by zone, coupon, payment method, place order |
| `/order-success` | Confirmation with order details |
| `/track-order` | Track by order number + mobile |
| `/login`, `/register` | Mobile OTP or password; forgot password via OTP |
| `/home` | Account dashboard; `/home/orders`, `/home/orders/[orderNumber]`, `/home/addresses`, `/home/wishlist`, `/home/profile` |

## How it talks to the API

- The browser never calls the ERP API. Server Components and Server Actions (`src/lib/actions.ts`) call it
  server-to-server (`src/lib/erp.ts`) with the integration token, or with the customer's token for account calls.
- Customer tokens and the cart id live in httpOnly cookies. `src/proxy.ts` renews an expired access token with
  the refresh token and guards `/home`.
- Catalogue reads (`src/lib/catalog.ts`) use `'use cache'` so pages prerender; carts, checkout and account data
  (`src/lib/store.ts`) are never cached.
