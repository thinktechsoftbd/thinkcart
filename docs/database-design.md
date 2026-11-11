# ThinkCart — Database Design (draft v0.2, for review)

PostgreSQL 15+ schema for a Bangladesh grocery / organic-food store modelled on the features of
ghorerbazar.com, built on top of the ThinkTech ERP database. The goal of this draft is to
**finalize the data model before writing app code**.

| File | What it is |
|---|---|
| [`database/schema.sql`](../database/schema.sql) | 55 tables (7 extended ERP tables + 48 e-commerce tables), indexes, constraints, triggers |
| [`database/seed_reference.sql`](../database/seed_reference.sql) | Lookup data: shipping zones, 8 divisions, 64 districts, payment methods, couriers, site settings |
| [`database/analytics_views.sql`](../database/analytics_views.sql) | 13 reporting views + 1 materialized view |

Apply in that order:

```bash
psql -d thinkcart -f database/schema.sql
psql -d thinkcart -f database/seed_reference.sql
psql -d thinkcart -f database/analytics_views.sql
```

**ERP prerequisites.** These ERP tables must already exist: `organization`, `lookup_data`,
`acc_sub_class`, `unit`, `tax_group`, `batch`, `"user"`.

---

## 1. Conventions

- **Singular table names.** SQL keywords and generic names get an `ecom_` prefix: `ecom_order`,
  `ecom_order_item`, `ecom_order_status_history`, `ecom_return`, `ecom_return_item`,
  `ecom_testimonial`, `ecom_page`.
- **`object_id uuid`** on every table, right after the primary key, with a unique index
  `ux_<table>_object_id`. Use it in URLs and APIs instead of the numeric id (the cart's
  `object_id` is also the cart cookie).
- **ERP tables keep ERP style:** `<table>_id` keys, `varchar`, `numeric(18,4)`, `timestamp(3)` in UTC,
  `created_by` / `updated_by`. Their e-commerce columns come after a `-- e-commerce` marker.
- **E-commerce tables:** `id` keys, `numeric(12,2)` BDT, text + CHECK, `timestamptz`.
- **Staff columns** (`created_by`, `assigned_to`, `moderated_by`, `processed_by`, `changed_by`, …)
  reference `"user"(id)`.
- **`division`, `district`, `area`** carry ERP audit columns: `is_active`, `created_at`, `created_by`,
  `updated_at`, `updated_by`. Their `shipping_zone_id` is nullable (falls back to
  `site_setting.shipping.default_zone_code`).
- `updated_at` is maintained by triggers: `set_updated_at()` for `timestamptz`, `set_updated_at_utc()`
  for ERP `timestamp(3)` columns.

---

## 2. How the e-commerce module uses the ERP

| Was (v0.1) | Now | Notes |
|---|---|---|
| `customers` + `suppliers` | **`supplier`** (ERP) | Customers are rows with `is_customer = true`. Phone lives in `mobile`; one web customer per mobile and per email (partial unique indexes). Web-only columns are nullable: `password_hash`, `gender`, `date_of_birth`, `mobile_verified_at`, `registered_at`, `blocked_at`, `block_reason`, `acquisition_source`. |
| `customer_addresses` + supplier address columns | **`supplier_address`** | `address_line1`, `address_line2`, `city`, `state`, `postal_code`, `country_code` moved off `supplier`. |
| `brands` | **`brand`** (ERP) | + `slug`, `logo_url`, `description`, `is_featured`, `sort_order` |
| `categories` | **`category`** (ERP) | + `slug`, `description`, `image_url`, `icon_url`, `is_featured`, `meta_title`, `meta_description` |
| `products` | **`product`** (ERP) | + `listing_type`, `slug`, `short_description`, `description`, `video_url`, `web_status`, `is_featured`, `sort_order`, `meta_title`, `meta_description`, `published_at` |
| `warehouses` | **`warehouse`** (ERP) | + `district_id` |
| `inventory_levels` + `stock_batches` | **`stock_balance`** (ERP) | `quantity`, `reserved_quantity`, `available_quantity` replace on-hand / reserved / available. + `purchase_order_item_id`, `batch_code`, `manufactured_on`, `expires_on`, `quantity_received`, `received_at`. Reorder point is `product.reorder_level`. |
| `inventory_movements` | **`stock_movement`** (ERP) | ERP movement types; + `reason_code` (`courier_return`, `customer_return`, `order_cancel`, `damage`, `expired`, `stock_count`). |
| `roles`, `permissions`, `role_permissions`, `staff_users` | ERP `"user"` | Removed; staff come from the ERP. |

### Products, sizes and stock

Every **sellable size is its own ERP product**. Sizes of one item are children of a **listing
product** through `product.parent_product_id`; a single-size item is its own listing.

```
product 1  "Sundarban Honey"       NonStock, listing_type = variable, slug, description, web_status
 ├─ product 2  "Sundarban Honey 500g"  Stock, parent = 1, sale_price 1200, mrp 1300  ── product_variant (title "500g")
 └─ product 3  "Sundarban Honey 1kg"   Stock, parent = 1, sale_price 2300, mrp 2500  ── product_variant (title "1kg")
product 4  "Gawa Ghee 1kg"         Stock, listing_type = simple  ── product_variant (title "1kg")
```

- Code, price, cost and stock come from the ERP: `product.product_code`, `sale_price`, `mrp`,
  `last_purchase_cost`, and `stock_balance` per `product_id`. ERP purchasing and accounting
  see web sales with no mapping.
- `product_variant` (one per sellable product, `product_id` is unique) holds only web settings:
  title, pack size / unit, shipping weight, strike-through price (`compare_at_price`, falls back to
  `mrp`), order limits, backorder, default size, sort.
- Listing-level tables point at the **listing** product: `product_image`, `product_category`,
  `product_tag`, `collection_product`, `product_relation`, `product_review`, `coupon_product`,
  `wishlist_item`.
- Size-level tables point at **`product_variant`**: `cart_item`, `campaign_item`, `bundle_item`,
  and `ecom_order_item` (which also stores the size's `product_id` for stock and cost).
- Listing of any size: `COALESCE(product.parent_product_id, product.product_id)`.

---

## 3. Modules

**MVP** = needed on day one. **Later** = can be added without changing the other tables.

| # | Module | Tables | Phase |
|---|---|---|---|
| 1 | Locations & shipping | `shipping_zone`, `shipping_rate`, `division`, `district`, `area` | MVP |
| 2 | Customers & suppliers | `supplier` (ERP), `supplier_address`, `otp_code` | MVP |
| 3 | Catalogue | `brand` (ERP), `category` (ERP), `product` (ERP), `product_category`, `product_variant`, `product_image`, `tag`, `product_tag`, `collection`, `collection_product`, `product_relation`, `bundle_item` | MVP |
| 4 | Stock | `warehouse` (ERP), `stock_balance` (ERP), `stock_movement` (ERP) | MVP |
|   | Purchasing | `purchase_order`, `purchase_order_item` | Later (or use ERP purchasing) |
| 5 | Promotions | `coupon`, `coupon_product`, `coupon_category` | MVP |
|   | Flash sales | `campaign`, `campaign_item` | Later |
| 6 | Sessions & carts | `visitor_session`, `cart`, `cart_item` | MVP |
|   | Wishlist | `wishlist_item` | Later |
| 7 | Orders | `payment_method`, `ecom_order`, `ecom_order_item`, `ecom_order_status_history` | MVP |
| 8 | Fulfilment | `courier`, `shipment`, `shipment_event` | MVP |
|   | COD settlement | `courier_payout` | Later |
| 9 | Payments & returns | `payment`, `ecom_return`, `ecom_return_item`, `refund` | MVP |
| 10 | Reviews & content | `product_review`, `review_image`, `banner`, `ecom_testimonial`, `ecom_page`, `site_setting` | MVP |
| 11 | Tracking & audit | `analytics_event`, `message_log`, `audit_log` | MVP |

Total: 55 tables (7 ERP, 48 e-commerce).

---

## 4. Core relationships

```mermaid
erDiagram
  supplier ||--o{ supplier_address : has
  supplier ||--o{ ecom_order : "places (as customer)"
  supplier ||--o{ cart : owns
  visitor_session ||--o{ cart : starts
  visitor_session ||--o{ ecom_order : attributes

  brand ||--o{ product : makes
  category ||--o{ product : "reporting category"
  product ||--o{ product : "parent of sizes"
  product ||--o| product_variant : "web settings"
  product ||--o{ stock_balance : "stock per warehouse / batch"
  product ||--o{ stock_movement : ledger
  warehouse ||--o{ stock_balance : holds
  product_variant ||--o{ bundle_item : "combo of"

  cart ||--o{ cart_item : contains
  cart_item }o--|| product_variant : for
  cart |o--o| ecom_order : "converts to"

  ecom_order ||--|{ ecom_order_item : contains
  ecom_order_item }o--|| product_variant : for
  ecom_order ||--o{ ecom_order_status_history : "status log"
  ecom_order ||--o{ payment : "paid by"
  ecom_order ||--o{ shipment : "shipped via"
  shipment }o--|| courier : carrier
  shipment ||--o{ shipment_event : tracking
  ecom_order ||--o{ ecom_return : "may have"
  ecom_return ||--|{ ecom_return_item : lists
  ecom_order }o--o| coupon : uses

  district ||--o{ area : contains
  shipping_zone ||--o{ district : "default zone"
  ecom_order }o--|| district : "ships to"
  product ||--o{ product_review : reviewed
```

---

## 5. Order data flow

```mermaid
flowchart TD
  A[Visitor lands<br/>from FB ad / Google / direct] -->|visitor_session<br/>analytics_event: page_view| B[Browse & search]
  B -->|analytics_event: product_view, search| C[Add to cart]
  C -->|cart, cart_item<br/>analytics_event: add_to_cart| D[Checkout form]
  D -->|cart.contact_name / contact_phone<br/>= incomplete order| E{Pressed Confirm?}
  E -- no --> X[v_incomplete_checkouts<br/>call centre follows up]
  E -- yes --> F[Order placed: pending]
  F -->|supplier find-or-create by mobile<br/>ecom_order, ecom_order_item snapshot<br/>ecom_order_status_history<br/>message_log: SMS| G[Call agent confirms]
  G -->|status confirmed<br/>stock_balance.reserved_quantity += qty| H[Picked & packed]
  H -->|shipment booked with courier| I[Shipped]
  I -->|stock_movement: Sale<br/>quantity -= qty, reserved -= qty| J{Courier outcome<br/>shipment_event}
  J -- delivered --> K[Delivered]
  J -- refused / unreachable --> L[Returned]
  K -->|payment: cod_collection| M[courier_payout<br/>COD settled]
  L -->|ecom_return, ecom_return_item<br/>stock_movement: SaleReturn| N[Restocked]
```

### What each step writes

| Step | Tables written |
|---|---|
| Visit | `visitor_session` (UTM, device, referrer), `analytics_event` |
| Add to cart | `cart` (cookie = `object_id`), `cart_item`, `analytics_event` |
| Typing in checkout | `cart.contact_*`, `checkout_started_at` |
| Place order | `supplier` (find-or-create by `mobile`, `is_customer = true`), `supplier_address`, `ecom_order`, `ecom_order_item`, `ecom_order_status_history`, `cart.status = 'converted'`, `message_log` |
| Online payment (bKash, card) | `payment` (`initiated` → `completed`), `ecom_order.paid_amount`, `payment_status` |
| Confirm | `ecom_order.status`, `confirmed_at`, `stock_balance.reserved_quantity` |
| Ship | `shipment`, `stock_balance`, `stock_movement` (`Sale`) |
| Courier webhook | `shipment_event`, `shipment.status`, then `ecom_order.status` |
| Delivered (COD) | `payment` (`cod_collection`, linked to shipment), `ecom_order.paid_amount` |
| Returned | `ecom_return`, `ecom_return_item`, `stock_movement` (`SaleReturn`), `stock_balance.quantity` |
| Refund | `refund`, `ecom_order.payment_status` |
| Courier pays out | `courier_payout`, `shipment.courier_payout_id` |

### Stock rules

| Event | `stock_balance` | `stock_movement` (`movement_type` / `reason_code`) |
|---|---|---|
| Order confirmed | `reserved_quantity += qty` | — |
| Cancelled before shipping | `reserved_quantity -= qty` | — |
| Shipped | `quantity -= qty`, `reserved_quantity -= qty` | `Sale`, −qty |
| Courier return, resellable | `quantity += qty` | `SaleReturn` / `courier_return`, +qty |
| Customer return, resellable | `quantity += qty` | `SaleReturn` / `customer_return`, +qty |
| Return damaged or expired | `quantity += qty` then `−qty` | `SaleReturn`, then `AdjustmentOut` / `damage` or `expired` |
| Stock count correction | set to counted | `AdjustmentIn` / `AdjustmentOut`, `stock_count` |
| Purchase received | `quantity += qty`, batch / expiry columns | `PurchaseReceipt`, +qty |

E-commerce movements use `source_document_type = 'EcomOrder'` or `'EcomReturn'`, `source_document_id`
= the row id and `source_document_no` = `ecom_order.order_number`. Combo / bundle variants apply these
rules to their **component** products (`bundle_item`). Write the movement and the balance change in
the same transaction.

### Money

```
ecom_order_item.line_total = quantity × unit_price        (unit_price = after any campaign price)
ecom_order.subtotal        = Σ line_total
ecom_order.grand_total     = subtotal − coupon_discount − manual_discount + shipping_fee   (generated column)
```

- `ecom_order_item.list_price` is `product.sale_price` at the time of sale; `unit_cost` is the size's
  cost at the time of sale (`stock_balance.average_cost` or `product.last_purchase_cost`).
- `coupon_discount_share` spreads the order coupon across lines, pro-rata, so revenue per product is
  net of discounts.
- `ecom_order.shipping_fee` is what the customer pays. `shipment.delivery_charge + cod_fee +
  return_charge` is what the courier charges you. The difference is your shipping margin.
- `ecom_order.paid_amount` must be updated by the app whenever a `payment` completes or a `refund`
  is processed.

---

## 6. Analytics views

Two revenue definitions are used everywhere, because many COD parcels come back:

- **Booked**: every order except `cancelled`.
- **Delivered**: `status = 'delivered'`. Money actually earned.

| View | Answers |
|---|---|
| `v_order_facts` | One row per order with COGS, courier cost, gateway fees, gross profit, shipping margin, new-vs-repeat flag |
| `v_order_item_facts` | One row per order line with listing product, net revenue, gross profit, campaign discount, returned quantity |
| `mv_daily_sales` *(materialized)* | Daily orders, booked vs delivered revenue, AOV, new vs repeat, discounts, gross profit, courier loss on returns |
| `v_product_performance_30d` | Per size: units, revenue, margin, returns, listing views, add-to-carts, stock |
| `v_customer_rfm` | Recency / frequency / monetary segments (champion, loyal, at_risk…) |
| `v_customer_cohorts` | Monthly retention cohorts |
| `v_phone_delivery_history` | Delivered / returned / cancelled per phone — check before confirming COD |
| `v_courier_performance` | Success rate, days to deliver, cost, COD still owed per courier |
| `v_district_sales` | Orders, revenue, returns by district and zone |
| `v_coupon_performance` | Discount given vs revenue per coupon |
| `v_daily_funnel` | Sessions → product view → cart → checkout → purchase |
| `v_incomplete_checkouts` | Call-centre list of abandoned checkouts with phone numbers |
| `v_low_stock`, `v_expiring_stock` | Sizes at or below `product.reorder_level`; batches expiring within 60 days |

Refresh the materialized view on a schedule: `REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_sales;`

---

## 7. Key design decisions

1. **Customers are ERP suppliers.** One party table with `is_customer` / `is_supplier`. Guests get a
   row with no `password_hash`, so repeat-purchase, RFM and fraud checks work for everyone. The app
   must normalise `mobile` to `01XXXXXXXXX` and generate `supplier_code` (e.g. `CUS-000123`).
2. **Each size is an ERP product.** Stock, cost, purchasing and accounting stay per `product_id`;
   `product_variant` only adds web settings.
3. **Orders are snapshots.** Name, code, price, cost, category and address are copied onto the order,
   so history never changes when the catalogue does.
4. **Stock = ERP ledger + balance.** `stock_movement` is append-only; `stock_balance` gives fast
   "available now".
5. **`product.category_id` for reporting.** A product can sit in many categories for browsing
   (`product_category`), but revenue is counted once.
6. **text + CHECK instead of ENUM** on e-commerce tables. Statuses can be added in one
   `ALTER TABLE … DROP/ADD CONSTRAINT`.
7. **`analytics_event` has no foreign keys** and a BRIN index. It is high-volume and append-only.
   Partition it by month once it passes a few million rows.
8. **No secrets in the database.** Courier and payment-gateway API keys go in environment variables.
   OTPs are stored hashed.
9. **Timestamps:** e-commerce tables use `timestamptz`; ERP-style tables use `timestamp(3)` in UTC.
   Reports convert to `Asia/Dhaka`.

---

## 8. Open questions to settle before we freeze v1

1. **Applying to the live ERP database.** `schema.sql` defines the 7 ERP tables in full. For the
   existing database we need a migration: `ALTER TABLE … ADD COLUMN` for each `-- e-commerce` block,
   copy supplier addresses into `supplier_address`, then drop the old supplier address columns.
   Anything in the ERP that still reads `supplier.address_line1` etc. must switch to `supplier_address`.
2. **`organization_id` on e-commerce tables?** ERP tables are per organization; `ecom_order`, `cart`,
   `coupon`, `campaign`, `collection`, `banner` are not. Needed if one database serves several stores.
3. **`batch` vs `stock_balance` batch columns.** If ERP `batch` already stores batch number,
   manufacturing and expiry dates, drop `batch_code`, `manufactured_on`, `expires_on` from
   `stock_balance`.
4. **Purchasing.** If the ERP already has purchase orders / receipts, drop `purchase_order` and
   `purchase_order_item` and link `stock_balance.purchase_order_item_id` to the ERP purchase line.
5. **When is stock reserved:** at order placement, or at call-centre confirmation? The draft assumes
   confirmation, because many COD orders are fake.
6. **Advance payment:** do outside-Dhaka COD orders pay the delivery fee in advance via bKash?
   (`payment.purpose = 'advance_delivery_fee'` is ready.)
7. **Which couriers first?** This decides which `area.courier_codes` mappings to load.
8. **Loyalty / reward points?** The reference site gives free gifts to regular customers. That works
   today with `ecom_order_item.is_free_gift`; a points system needs 2 more tables.
9. **Not included yet:** blog / recipes, mobile-app push tokens, multi-vendor marketplace,
   B2B / wholesale pricing.
