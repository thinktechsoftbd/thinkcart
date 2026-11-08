# ThinkCart — Database Design (draft v0.1, for review)

PostgreSQL 15+ schema for a Bangladesh grocery / organic-food store modelled on the features of
ghorerbazar.com. The goal of this draft is to **finalize the data model before writing app code**.

| File | What it is |
|---|---|
| [`database/schema.sql`](../database/schema.sql) | 61 tables, indexes, constraints, `updated_at` triggers |
| [`database/seed_reference.sql`](../database/seed_reference.sql) | Lookup data: shipping zones, 8 divisions, 64 districts, payment methods, couriers, roles/permissions |
| [`database/analytics_views.sql`](../database/analytics_views.sql) | 13 reporting views + 1 materialized view |

Apply in that order:

```bash
psql -d thinkcart -f database/schema.sql
psql -d thinkcart -f database/seed_reference.sql
psql -d thinkcart -f database/analytics_views.sql
```

---

## 1. What the reference site does → where it lives

| Feature seen on the site | Tables |
|---|---|
| Featured categories (Oil & Ghee, Honey, Dates, Spices…) | `categories.is_featured` |
| "Our Brands" | `brands` |
| Same item in several sizes (500g / 1kg / 5 liter, 15g × 24 box) | `product_variants` (`title`, `pack_size`, `pack_unit`) |
| Strike-through price, "Save ৳100 / Save 5%" | `product_variants.compare_at_price` |
| Badges: Best Selling, New Arrival, Offered Items | `tags` with `tag_type = 'badge'` |
| Home sections: Top Selling, Premium Dates, Cooking Essentials, Organic Certified, Just For You | `collections`, `collection_products` |
| Combos (Shahi Masala Combo) | `products.product_type = 'bundle'` + `bundle_items` |
| Frequently bought together / Related products | `product_relations` |
| Product video, rich description | `products.video_url`, `products.description` |
| Reviews with 1–5 rating, "Recommended", up to 3 photos | `product_reviews`, `review_images` |
| Customer testimonials on home page | `testimonials` |
| Buy Now / Add to Cart / Order on WhatsApp / Call for Order | `carts`, `orders.channel`, `analytics_events` (`click_whatsapp`, `click_call`) |
| Free gift for regular customers | `order_items.is_free_gift` |

Typical Bangladesh e-commerce needs that the schema also covers: phone-first customers and guest
checkout, OTP, Inside/Outside Dhaka delivery fees, COD + bKash/Nagad, call-centre confirmation,
"incomplete order" follow-up, courier booking (Steadfast, Pathao, RedX…), courier returns, COD
settlement, and phone-number delivery-success ("fraud") checks.

---

## 2. Modules

**Launch (MVP)** = needed on day one. **Later** = can be added without changing the other tables.

| # | Module | Tables | Phase |
|---|---|---|---|
| 1 | Locations & shipping | `shipping_zones`, `shipping_rates`, `divisions`, `districts`, `areas` | MVP |
| 2 | Staff & access | `roles`, `permissions`, `role_permissions`, `staff_users` | MVP |
| 3 | Customers | `customers`, `customer_addresses`, `otp_codes` | MVP |
| 4 | Catalogue | `brands`, `categories`, `products`, `product_categories`, `product_variants`, `product_images`, `tags`, `product_tags`, `collections`, `collection_products`, `product_relations`, `bundle_items` | MVP |
| 5 | Inventory | `warehouses`, `inventory_levels`, `inventory_movements` | MVP |
|   | Purchasing & expiry | `suppliers`, `purchase_orders`, `purchase_order_items`, `stock_batches` | Later |
| 6 | Promotions | `coupons`, `coupon_products`, `coupon_categories` | MVP |
|   | Flash sales | `campaigns`, `campaign_items` | Later |
| 7 | Sessions & carts | `visitor_sessions`, `carts`, `cart_items` | MVP |
|   | Wishlist | `wishlist_items` | Later |
| 8 | Orders | `payment_methods`, `orders`, `order_items`, `order_status_history` | MVP |
| 9 | Fulfilment | `couriers`, `shipments`, `shipment_events` | MVP |
|   | COD settlement | `courier_payouts` | Later |
| 10 | Payments & returns | `payments`, `returns`, `return_items`, `refunds` | MVP |
| 11 | Reviews & content | `product_reviews`, `review_images`, `banners`, `testimonials`, `pages`, `site_settings` | MVP |
| 12 | Tracking & audit | `analytics_events`, `message_logs`, `audit_logs` | MVP |

Total: 61 tables (53 MVP, 8 later).

---

## 3. Core relationships

```mermaid
erDiagram
  customers ||--o{ customer_addresses : has
  customers ||--o{ orders : places
  customers ||--o{ carts : owns
  visitor_sessions ||--o{ carts : starts
  visitor_sessions ||--o{ orders : attributes

  brands ||--o{ products : makes
  categories ||--o{ products : "primary category"
  products ||--|{ product_variants : "sold as"
  product_variants ||--o{ bundle_items : "combo of"
  product_variants ||--o{ inventory_levels : "stock per warehouse"
  product_variants ||--o{ inventory_movements : ledger
  warehouses ||--o{ inventory_levels : holds

  carts ||--o{ cart_items : contains
  cart_items }o--|| product_variants : for
  carts |o--o| orders : "converts to"

  orders ||--|{ order_items : contains
  order_items }o--|| product_variants : for
  orders ||--o{ order_status_history : "status log"
  orders ||--o{ payments : "paid by"
  orders ||--o{ shipments : "shipped via"
  shipments }o--|| couriers : carrier
  shipments ||--o{ shipment_events : tracking
  orders ||--o{ returns : "may have"
  returns ||--|{ return_items : lists
  orders }o--o| coupons : uses

  districts ||--o{ areas : contains
  shipping_zones ||--o{ districts : "default zone"
  orders }o--|| districts : "ships to"
  products ||--o{ product_reviews : reviewed
```

---

## 4. Order data flow

```mermaid
flowchart TD
  A[Visitor lands<br/>from FB ad / Google / direct] -->|visitor_sessions<br/>analytics_events: page_view| B[Browse & search]
  B -->|analytics_events: product_view, search| C[Add to cart]
  C -->|carts, cart_items<br/>analytics_events: add_to_cart| D[Checkout form]
  D -->|carts.contact_name / contact_phone<br/>= incomplete order| E{Pressed Confirm?}
  E -- no --> X[v_incomplete_checkouts<br/>call centre follows up]
  E -- yes --> F[Order placed: pending]
  F -->|customers upsert by phone<br/>orders, order_items snapshot<br/>order_status_history<br/>message_logs: SMS| G[Call agent confirms]
  G -->|status confirmed<br/>inventory_levels.reserved += qty| H[Picked & packed]
  H -->|shipments booked with courier| I[Shipped]
  I -->|inventory_movements: sale<br/>on_hand -= qty, reserved -= qty| J{Courier outcome<br/>shipment_events}
  J -- delivered --> K[Delivered]
  J -- refused / unreachable --> L[Returned]
  K -->|payments: cod_collection| M[courier_payouts<br/>COD settled]
  L -->|returns, return_items<br/>inventory_movements: courier_return| N[Restocked]
```

### What each step writes

| Step | Tables written |
|---|---|
| Visit | `visitor_sessions` (UTM, device, referrer), `analytics_events` |
| Add to cart | `carts` (cookie `token`), `cart_items`, `analytics_events` |
| Typing in checkout | `carts.contact_*`, `checkout_started_at` |
| Place order | `customers` (find-or-create by phone), `customer_addresses`, `orders`, `order_items`, `order_status_history`, `carts.status = 'converted'`, `message_logs` |
| Online payment (bKash, card) | `payments` (`initiated` → `completed`), `orders.paid_amount`, `orders.payment_status` |
| Confirm | `orders.status`, `confirmed_at`, `inventory_levels.reserved` |
| Ship | `shipments`, `inventory_levels`, `inventory_movements` (`sale`) |
| Courier webhook | `shipment_events`, `shipments.status`, then `orders.status` |
| Delivered (COD) | `payments` (`cod_collection`, linked to shipment), `orders.paid_amount` |
| Returned | `returns`, `return_items`, `inventory_movements` (`courier_return`), `inventory_levels.on_hand` |
| Refund | `refunds`, `orders.payment_status` |
| Courier pays out | `courier_payouts`, `shipments.courier_payout_id` |

### Stock rules

| Event | `inventory_levels` | `inventory_movements` |
|---|---|---|
| Order confirmed | `reserved += qty` | — |
| Cancelled before shipping | `reserved -= qty` | — |
| Shipped | `on_hand -= qty`, `reserved -= qty` | `sale`, −qty |
| Return received, resellable | `on_hand += qty` | `courier_return` / `customer_return`, +qty |
| Return damaged | `on_hand += qty` then `−qty` | return +qty, then `damage` −qty |
| Purchase received | `on_hand += qty` | `purchase_receive`, +qty (+ `stock_batches` row) |
| Stock count correction | set to counted | `adjustment`, ±difference |

Combo / bundle variants apply these rules to their **component** variants (`bundle_items`).
Write the movement and the level change in the same transaction.

### Money

```
order_items.line_total = quantity × unit_price          (unit_price = after any campaign price)
orders.subtotal        = Σ line_total
orders.grand_total     = subtotal − coupon_discount − manual_discount + shipping_fee   (generated column)
```

- `order_items.coupon_discount_share` spreads the order coupon across lines, pro-rata, so revenue per product is net of discounts.
- `order_items.unit_cost` is copied from `product_variants.cost_price` at the time of sale, so gross profit stays correct when costs change.
- `orders.shipping_fee` is what the customer pays. `shipments.delivery_charge + cod_fee + return_charge` is what the courier charges you. The difference is your shipping margin.
- `orders.paid_amount` must be updated by the app whenever a `payments` row completes or a `refunds` row is processed.

---

## 5. Analytics views

Two revenue definitions are used everywhere, because many COD parcels come back:

- **Booked**: every order except `cancelled`.
- **Delivered**: `status = 'delivered'`. Money actually earned.

| View | Answers |
|---|---|
| `v_order_facts` | One row per order with COGS, courier cost, gateway fees, gross profit, shipping margin, new-vs-repeat flag |
| `v_order_item_facts` | One row per order line with net revenue, gross profit, campaign discount, returned quantity |
| `mv_daily_sales` *(materialized)* | Daily orders, booked vs delivered revenue, AOV, new vs repeat, discounts, gross profit, courier loss on returns |
| `v_product_performance_30d` | Per variant: units, revenue, margin, returns, views, add-to-carts, stock |
| `v_customer_rfm` | Recency / frequency / monetary segments (champion, loyal, at_risk…) |
| `v_customer_cohorts` | Monthly retention cohorts |
| `v_phone_delivery_history` | Delivered / returned / cancelled per phone — check before confirming COD |
| `v_courier_performance` | Success rate, days to deliver, cost, COD still owed per courier |
| `v_district_sales` | Orders, revenue, returns by district and zone |
| `v_coupon_performance` | Discount given vs revenue per coupon |
| `v_daily_funnel` | Sessions → product view → cart → checkout → purchase |
| `v_incomplete_checkouts` | Call-centre list of abandoned checkouts with phone numbers |
| `v_low_stock`, `v_expiring_stock` | Reorder list; batches expiring within 60 days |

Refresh the materialized view on a schedule: `REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_sales;`

---

## 6. Key design decisions

1. **One customer per phone number.** Guests get a `customers` row with no password, so repeat-purchase, RFM and fraud checks work for everyone. Phone is normalised to `01XXXXXXXXX` and enforced by a CHECK.
2. **Everything sells a variant.** A product with one size still has one default variant. Carts, orders, stock and campaigns point at `product_variants`, so adding sizes later needs no migration.
3. **Orders are snapshots.** Name, SKU, price, cost, category and address are copied onto the order, so history never changes when the catalogue does.
4. **Stock = ledger + snapshot.** `inventory_movements` is append-only, so you always know why stock changed. `inventory_levels` gives fast "available now".
5. **`primary_category_id` for reporting.** A product can sit in many categories for browsing, but revenue is counted once.
6. **text + CHECK instead of ENUM.** Statuses can be added in one `ALTER TABLE … DROP/ADD CONSTRAINT`.
7. **`analytics_events` has no foreign keys** and a BRIN index. It is high-volume and append-only. Partition it by month once it passes a few million rows.
8. **No secrets in the database.** Courier and payment-gateway API keys go in environment variables. OTPs are stored hashed.
9. **Timestamps are `timestamptz`.** Reports convert to `Asia/Dhaka`.

---

## 7. Open questions to settle before we freeze v1

1. **Sizes as variants or separate products?** The reference site lists "Ajwa Dates 500g" and "Ajwa Dates 1kg" as separate products. The schema supports both. Recommended: variants, since they make reviews, SEO and per-kg price analysis cleaner.
2. **When is stock reserved:** at order placement, or at call-centre confirmation? The draft assumes confirmation, because many COD orders are fake.
3. **Advance payment:** do outside-Dhaka COD orders pay the delivery fee in advance via bKash? (`payments.purpose = 'advance_delivery_fee'` is ready.)
4. **Which couriers first?** This decides which `areas.courier_codes` mappings to load.
5. **Bangla content:** are `name_bn` columns on categories, products and locations enough, or do you need full bilingual descriptions (a translations table)?
6. **Loyalty / reward points?** The site gives free gifts to regular customers. That works today with `is_free_gift`; a points system needs 2 more tables.
7. **One warehouse or several?** The schema supports several; the admin UI can hide it if there is only one.
8. **Not included yet:** blog / recipes, mobile-app push tokens, multi-vendor marketplace, B2B / wholesale pricing. Say if any of these are in scope.
