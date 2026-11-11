-- =============================================================================
-- ThinkCart — reporting views (run after schema.sql)
--
-- Revenue definitions used throughout:
--   booked    = every order except 'cancelled'   (what customers committed to)
--   delivered = status 'delivered'               (money actually earned — matters
--                                                 because COD orders get returned)
-- Dates are reported in Asia/Dhaka.
--
-- Product model: ecom_order_item.product_id is the sellable size (ERP product).
-- Its listing is COALESCE(product.parent_product_id, product.product_id).
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- One row per order with costs attached. Base for most sales reports.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_order_facts AS
SELECT
  o.id                                         AS order_id,
  o.order_number,
  o.customer_id,
  o.channel,
  o.status,
  o.payment_method_code,
  o.shipping_zone_id,
  o.shipping_district_id,
  o.coupon_id,
  o.utm_source,
  o.utm_medium,
  o.utm_campaign,
  o.placed_at,
  (o.placed_at AT TIME ZONE 'Asia/Dhaka')::date AS order_date,
  o.status <> 'cancelled'                      AS is_booked,
  o.status = 'delivered'                       AS is_delivered,
  o.subtotal,
  o.coupon_discount + o.manual_discount        AS discount_total,
  o.shipping_fee,
  o.grand_total,
  o.paid_amount,
  i.line_count,
  i.units,
  i.cogs,
  o.subtotal - o.coupon_discount - o.manual_discount              AS merchandise_revenue,
  o.subtotal - o.coupon_discount - o.manual_discount - i.cogs     AS gross_profit,
  COALESCE(s.courier_cost, 0)                  AS courier_cost,
  o.shipping_fee - COALESCE(s.courier_cost, 0) AS shipping_margin,
  COALESCE(p.gateway_fees, 0)                  AS gateway_fees,
  -- 1 = customer's first booked order, 2 = second, … (NULL for cancelled orders)
  CASE WHEN o.status <> 'cancelled' THEN
    row_number() OVER (PARTITION BY o.customer_id, (o.status <> 'cancelled') ORDER BY o.placed_at)
  END                                          AS customer_order_seq
FROM ecom_order o
LEFT JOIN LATERAL (
  SELECT count(*)                                       AS line_count,
         COALESCE(sum(oi.quantity), 0)::int             AS units,
         COALESCE(sum(oi.quantity * COALESCE(oi.unit_cost, 0)), 0) AS cogs
  FROM ecom_order_item oi
  WHERE oi.order_id = o.id
) i ON true
LEFT JOIN LATERAL (
  SELECT sum(sh.delivery_charge + sh.cod_fee + sh.return_charge) AS courier_cost
  FROM shipment sh
  WHERE sh.order_id = o.id
) s ON true
LEFT JOIN LATERAL (
  SELECT sum(pm.gateway_fee) AS gateway_fees
  FROM payment pm
  WHERE pm.order_id = o.id AND pm.status = 'completed'
) p ON true;


-- -----------------------------------------------------------------------------
-- One row per order line, with returns netted. Base for product / category / brand reports.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_order_item_facts AS
SELECT
  oi.id                                          AS order_item_id,
  oi.order_id,
  o.customer_id,
  o.status                                       AS order_status,
  o.channel,
  (o.placed_at AT TIME ZONE 'Asia/Dhaka')::date  AS order_date,
  COALESCE(p.parent_product_id, p.product_id)    AS listing_product_id,
  oi.product_id,
  oi.product_variant_id,
  oi.sku,
  oi.product_name,
  oi.variant_title,
  oi.category_id,
  COALESCE(p.brand_id, lp.brand_id)              AS brand_id,
  oi.quantity,
  oi.list_price,
  oi.unit_price,
  oi.unit_cost,
  oi.line_total,
  oi.coupon_discount_share,
  oi.line_total - oi.coupon_discount_share                                         AS net_revenue,
  oi.line_total - oi.coupon_discount_share - oi.quantity * COALESCE(oi.unit_cost, 0) AS gross_profit,
  (oi.list_price - oi.unit_price) * oi.quantity                                    AS campaign_discount,
  oi.campaign_id,
  oi.is_free_gift,
  COALESCE(r.quantity_returned, 0)::int          AS quantity_returned
FROM ecom_order_item oi
JOIN ecom_order o     ON o.id = oi.order_id
JOIN product p        ON p.product_id = oi.product_id
LEFT JOIN product lp  ON lp.product_id = p.parent_product_id
LEFT JOIN (
  SELECT ri.order_item_id, sum(ri.quantity) AS quantity_returned
  FROM ecom_return_item ri
  JOIN ecom_return rt ON rt.id = ri.return_id
  WHERE rt.status NOT IN ('requested', 'rejected')
  GROUP BY ri.order_item_id
) r ON r.order_item_id = oi.id;


-- -----------------------------------------------------------------------------
-- Daily KPIs (materialized — refresh nightly or hourly:
--   REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_sales;)
-- Grouped by the day the order was PLACED, so delivered_* for recent days
-- keeps growing as orders get delivered.
-- -----------------------------------------------------------------------------
CREATE MATERIALIZED VIEW mv_daily_sales AS
SELECT
  order_date,
  count(*)                                                    AS orders_placed,
  count(*) FILTER (WHERE is_booked)                           AS orders_booked,
  count(*) FILTER (WHERE status = 'cancelled')                AS orders_cancelled,
  count(*) FILTER (WHERE status = 'delivered')                AS orders_delivered,
  count(*) FILTER (WHERE status = 'returned')                 AS orders_returned,
  count(*) FILTER (WHERE customer_order_seq = 1)              AS new_customer_orders,
  count(*) FILTER (WHERE customer_order_seq > 1)              AS repeat_customer_orders,
  COALESCE(sum(units) FILTER (WHERE is_booked), 0)            AS units_booked,
  COALESCE(sum(grand_total) FILTER (WHERE is_booked), 0)      AS booked_revenue,
  COALESCE(sum(grand_total) FILTER (WHERE is_delivered), 0)   AS delivered_revenue,
  COALESCE(sum(discount_total) FILTER (WHERE is_booked), 0)   AS discounts_given,
  COALESCE(sum(gross_profit) FILTER (WHERE is_delivered), 0)  AS delivered_gross_profit,
  COALESCE(sum(shipping_margin) FILTER (WHERE is_delivered), 0) AS delivered_shipping_margin,
  COALESCE(sum(courier_cost) FILTER (WHERE status = 'returned'), 0) AS return_courier_loss,  -- fees paid on parcels that came back
  round(avg(grand_total) FILTER (WHERE is_booked), 2)         AS avg_order_value
FROM v_order_facts
GROUP BY order_date;

CREATE UNIQUE INDEX ux_mv_daily_sales_order_date ON mv_daily_sales (order_date);


-- -----------------------------------------------------------------------------
-- Product performance, last 30 days. One row per web variant (sellable size).
-- Sales, add-to-carts and stock are per size; product_views are per listing
-- (repeated on each size row — don't sum them).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_product_performance_30d AS
WITH sales AS (
  SELECT product_variant_id,
         sum(quantity)          FILTER (WHERE order_status <> 'cancelled') AS units_booked,
         sum(quantity)          FILTER (WHERE order_status = 'delivered')  AS units_delivered,
         sum(net_revenue)       FILTER (WHERE order_status = 'delivered')  AS delivered_revenue,
         sum(gross_profit)      FILTER (WHERE order_status = 'delivered')  AS delivered_gross_profit,
         sum(quantity_returned)                                            AS units_returned
  FROM v_order_item_facts
  WHERE order_date >= (now() AT TIME ZONE 'Asia/Dhaka')::date - 30
  GROUP BY product_variant_id
),
views AS (
  SELECT product_id, count(*) AS product_views
  FROM analytics_event
  WHERE event_name = 'product_view'
    AND occurred_at >= now() - interval '30 days'
    AND product_id IS NOT NULL
  GROUP BY product_id
),
carts AS (
  SELECT product_variant_id, count(*) AS add_to_carts
  FROM analytics_event
  WHERE event_name = 'add_to_cart'
    AND occurred_at >= now() - interval '30 days'
    AND product_variant_id IS NOT NULL
  GROUP BY product_variant_id
),
stock AS (
  SELECT product_id, sum(available_quantity) AS available
  FROM stock_balance
  GROUP BY product_id
)
SELECT
  pv.id                                          AS product_variant_id,
  p.product_id,
  p.product_code                                 AS sku,
  COALESCE(p.parent_product_id, p.product_id)    AS listing_product_id,
  COALESCE(lp.product_name, p.product_name)      AS listing_name,
  pv.title                                       AS variant_title,
  c.category_name                                AS category,
  b.brand_name                                   AS brand,
  p.sale_price                                   AS price,
  p.last_purchase_cost                           AS cost_price,
  round(100 * (p.sale_price - p.last_purchase_cost) / NULLIF(p.sale_price, 0), 1) AS list_margin_pct,
  COALESCE(s.units_booked, 0)            AS units_booked,
  COALESCE(s.units_delivered, 0)         AS units_delivered,
  COALESCE(s.units_returned, 0)          AS units_returned,
  COALESCE(s.delivered_revenue, 0)       AS delivered_revenue,
  COALESCE(s.delivered_gross_profit, 0)  AS delivered_gross_profit,
  COALESCE(v.product_views, 0)           AS product_views,
  COALESCE(ac.add_to_carts, 0)           AS add_to_carts,
  COALESCE(st.available, 0)              AS stock_available
FROM product_variant pv
JOIN product p        ON p.product_id = pv.product_id
LEFT JOIN product lp  ON lp.product_id = p.parent_product_id
LEFT JOIN category c  ON c.category_id = COALESCE(p.category_id, lp.category_id)
LEFT JOIN brand b     ON b.brand_id = COALESCE(p.brand_id, lp.brand_id)
LEFT JOIN sales s     ON s.product_variant_id = pv.id
LEFT JOIN views v     ON v.product_id = COALESCE(p.parent_product_id, p.product_id)
LEFT JOIN carts ac    ON ac.product_variant_id = pv.id
LEFT JOIN stock st    ON st.product_id = p.product_id;


-- -----------------------------------------------------------------------------
-- RFM segmentation on delivered orders (for retention campaigns, SMS offers).
-- Scores are quintiles RELATIVE to your other customers, so segments only become
-- meaningful once you have a few hundred buyers.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_customer_rfm AS
WITH stats AS (
  SELECT customer_id,
         min(placed_at)   AS first_order_at,
         max(placed_at)   AS last_order_at,
         count(*)         AS delivered_orders,
         sum(grand_total) AS lifetime_value
  FROM ecom_order
  WHERE status = 'delivered'
  GROUP BY customer_id
),
scored AS (
  SELECT st.*,
         (now() AT TIME ZONE 'Asia/Dhaka')::date - (st.last_order_at AT TIME ZONE 'Asia/Dhaka')::date AS recency_days,
         ntile(5) OVER (ORDER BY st.last_order_at)    AS r_score,
         ntile(5) OVER (ORDER BY st.delivered_orders) AS f_score,
         ntile(5) OVER (ORDER BY st.lifetime_value)   AS m_score
  FROM stats st
)
SELECT
  cu.supplier_id    AS customer_id,
  cu.supplier_name  AS customer_name,
  cu.mobile,
  sc.first_order_at,
  sc.last_order_at,
  sc.recency_days,
  sc.delivered_orders,
  sc.lifetime_value,
  round(sc.lifetime_value / sc.delivered_orders, 2) AS avg_order_value,
  sc.r_score, sc.f_score, sc.m_score,
  CASE
    WHEN sc.r_score >= 4 AND sc.f_score >= 4 THEN 'champion'
    WHEN sc.r_score >= 3 AND sc.f_score >= 3 THEN 'loyal'
    WHEN sc.r_score >= 4                     THEN 'new_or_promising'
    WHEN sc.r_score <= 2 AND sc.f_score >= 3 THEN 'at_risk'
    WHEN sc.r_score <= 2                     THEN 'hibernating'
    ELSE 'needs_attention'
  END AS segment
FROM scored sc
JOIN supplier cu ON cu.supplier_id = sc.customer_id;


-- -----------------------------------------------------------------------------
-- Monthly cohort retention: of customers whose first delivered order was in
-- cohort_month, how many ordered again N months later.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_customer_cohorts AS
WITH delivered AS (
  SELECT customer_id,
         date_trunc('month', placed_at AT TIME ZONE 'Asia/Dhaka')::date AS order_month
  FROM ecom_order
  WHERE status = 'delivered'
),
firsts AS (
  SELECT customer_id, min(order_month) AS cohort_month
  FROM delivered
  GROUP BY customer_id
)
SELECT
  f.cohort_month,
  ((extract(year FROM d.order_month) - extract(year FROM f.cohort_month)) * 12
    + extract(month FROM d.order_month) - extract(month FROM f.cohort_month))::int AS months_since_first,
  count(DISTINCT d.customer_id) AS customers
FROM firsts f
JOIN delivered d USING (customer_id)
GROUP BY 1, 2;


-- -----------------------------------------------------------------------------
-- Delivery success per phone number — the "fraud check" before confirming a COD order.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_phone_delivery_history AS
SELECT
  o.shipping_phone                                         AS phone,
  count(*)                                                 AS total_orders,
  count(*) FILTER (WHERE o.status = 'delivered')           AS delivered,
  count(*) FILTER (WHERE o.status = 'returned')            AS returned,
  count(*) FILTER (WHERE o.status = 'cancelled')           AS cancelled,
  round(100.0 * count(*) FILTER (WHERE o.status = 'delivered')
        / NULLIF(count(*) FILTER (WHERE o.status IN ('delivered', 'returned')), 0), 1) AS success_rate_pct,
  max(o.placed_at)                                         AS last_order_at
FROM ecom_order o
GROUP BY o.shipping_phone;


-- -----------------------------------------------------------------------------
-- Courier comparison: success rate, speed, cost, COD still owed to us.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_courier_performance AS
SELECT
  c.id                                                       AS courier_id,
  c.name                                                     AS courier,
  count(*)                                                   AS shipments,
  count(*) FILTER (WHERE s.status IN ('delivered', 'partial_delivered')) AS delivered,
  count(*) FILTER (WHERE s.status IN ('returning', 'returned'))         AS returned,
  round(100.0 * count(*) FILTER (WHERE s.status IN ('delivered', 'partial_delivered'))
        / NULLIF(count(*) FILTER (WHERE s.status IN ('delivered', 'partial_delivered', 'returned')), 0), 1)
                                                             AS success_rate_pct,
  round(avg(extract(epoch FROM s.delivered_at - s.picked_up_at) / 86400), 1) AS avg_days_pickup_to_delivery,
  sum(s.delivery_charge + s.cod_fee + s.return_charge)       AS total_courier_cost,
  COALESCE(sum(s.collected_amount) FILTER (
    WHERE s.courier_payout_id IS NULL AND s.status IN ('delivered', 'partial_delivered')), 0)
                                                             AS cod_awaiting_payout
FROM shipment s
JOIN courier c ON c.id = s.courier_id
GROUP BY c.id, c.name;


-- -----------------------------------------------------------------------------
-- Sales by district / zone — where to target ads, where returns are high.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_district_sales AS
SELECT
  d.id                                                    AS district_id,
  d.name                                                  AS district,
  z.name                                                  AS shipping_zone,
  count(*) FILTER (WHERE f.is_booked)                     AS orders_booked,
  count(*) FILTER (WHERE f.status = 'delivered')          AS orders_delivered,
  count(*) FILTER (WHERE f.status = 'returned')           AS orders_returned,
  COALESCE(sum(f.grand_total) FILTER (WHERE f.is_delivered), 0) AS delivered_revenue,
  count(DISTINCT f.customer_id) FILTER (WHERE f.is_booked) AS customers
FROM v_order_facts f
JOIN district d      ON d.id = f.shipping_district_id
JOIN shipping_zone z ON z.id = f.shipping_zone_id
GROUP BY d.id, d.name, z.name;


-- -----------------------------------------------------------------------------
-- Coupon ROI.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_coupon_performance AS
SELECT
  cp.id                                                         AS coupon_id,
  cp.code,
  cp.discount_type,
  count(o.id) FILTER (WHERE o.status <> 'cancelled')            AS orders_booked,
  count(o.id) FILTER (WHERE o.status = 'delivered')             AS orders_delivered,
  count(DISTINCT o.customer_id) FILTER (WHERE o.status <> 'cancelled') AS customers,
  COALESCE(sum(o.coupon_discount) FILTER (WHERE o.status = 'delivered'), 0) AS discount_given,
  COALESCE(sum(o.grand_total)     FILTER (WHERE o.status = 'delivered'), 0) AS delivered_revenue
FROM coupon cp
LEFT JOIN ecom_order o ON o.coupon_id = cp.id
GROUP BY cp.id, cp.code, cp.discount_type;


-- -----------------------------------------------------------------------------
-- Daily shopping funnel from tracked events.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_daily_funnel AS
SELECT
  (occurred_at AT TIME ZONE 'Asia/Dhaka')::date                                   AS day,
  count(DISTINCT session_id)                                                      AS sessions,
  count(DISTINCT session_id) FILTER (WHERE event_name = 'product_view')           AS sessions_viewed_product,
  count(DISTINCT session_id) FILTER (WHERE event_name = 'add_to_cart')            AS sessions_added_to_cart,
  count(DISTINCT session_id) FILTER (WHERE event_name = 'begin_checkout')         AS sessions_began_checkout,
  count(DISTINCT session_id) FILTER (WHERE event_name = 'purchase')               AS sessions_purchased,
  count(DISTINCT session_id) FILTER (WHERE event_name IN ('click_whatsapp', 'click_call')) AS sessions_contacted
FROM analytics_event
GROUP BY 1;


-- -----------------------------------------------------------------------------
-- Operations: incomplete checkouts for the call centre to follow up.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_incomplete_checkouts AS
SELECT
  ca.id                                   AS cart_id,
  ca.contact_name,
  ca.contact_phone,
  ca.contact_address,
  ca.checkout_started_at,
  ca.updated_at                           AS last_activity_at,
  count(ci.id)                            AS line_count,
  sum(ci.quantity * ci.unit_price)        AS cart_value,
  ca.followed_up_by,
  ca.followed_up_at
FROM cart ca
JOIN cart_item ci ON ci.cart_id = ca.id
WHERE ca.status = 'active'
  AND ca.contact_phone IS NOT NULL
  AND ca.checkout_started_at < now() - interval '30 minutes'
  AND NOT EXISTS (
    SELECT 1 FROM ecom_order o
    WHERE o.shipping_phone = ca.contact_phone
      AND o.placed_at >= ca.checkout_started_at
  )
GROUP BY ca.id;


-- -----------------------------------------------------------------------------
-- Operations: stock alerts for sizes sold online.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_low_stock AS
SELECT
  w.warehouse_name                AS warehouse,
  p.product_id,
  p.product_code                  AS sku,
  p.product_name,
  pv.title                        AS variant_title,
  sum(sb.quantity)                AS quantity,
  sum(sb.reserved_quantity)       AS reserved,
  sum(sb.available_quantity)      AS available,
  p.reorder_level
FROM stock_balance sb
JOIN product p          ON p.product_id = sb.product_id
JOIN product_variant pv ON pv.product_id = p.product_id
JOIN warehouse w        ON w.warehouse_id = sb.warehouse_id
WHERE p.is_active
  AND p.product_type = 'Stock'
  AND pv.status = 'active'
GROUP BY w.warehouse_name, p.product_id, p.product_code, p.product_name, pv.title, p.reorder_level
HAVING sum(sb.available_quantity) <= p.reorder_level;

CREATE OR REPLACE VIEW v_expiring_stock AS
SELECT
  w.warehouse_name                           AS warehouse,
  p.product_code                             AS sku,
  p.product_name,
  pv.title                                   AS variant_title,
  sb.batch_id,
  sb.batch_code,
  sb.expires_on,
  sb.expires_on - current_date               AS days_left,
  sb.quantity,
  round(sb.quantity * sb.average_cost, 2)    AS value_at_cost
FROM stock_balance sb
JOIN product p               ON p.product_id = sb.product_id
JOIN warehouse w             ON w.warehouse_id = sb.warehouse_id
LEFT JOIN product_variant pv ON pv.product_id = p.product_id
WHERE sb.quantity > 0
  AND sb.expires_on IS NOT NULL
  AND sb.expires_on <= current_date + 60;

COMMIT;
