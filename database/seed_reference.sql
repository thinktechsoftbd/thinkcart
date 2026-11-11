-- =============================================================================
-- ThinkCart — reference / lookup data (run after schema.sql)
-- Fees and rates below are PLACEHOLDERS — replace them with your real numbers.
-- Staff roles and permissions come from the ERP, so they are not seeded here.
-- =============================================================================

BEGIN;

INSERT INTO shipping_zone (code, name, min_delivery_days, max_delivery_days) VALUES
  ('inside_dhaka',  'Inside Dhaka',  1, 2),
  ('dhaka_suburb',  'Dhaka Suburbs', 2, 3),
  ('outside_dhaka', 'Outside Dhaka', 2, 5);

-- PLACEHOLDER fees (BDT) by weight band.
INSERT INTO shipping_rate (shipping_zone_id, min_weight_g, max_weight_g, fee)
SELECT z.id, r.min_g, r.max_g, r.fee
FROM shipping_zone z
JOIN (VALUES
  ('inside_dhaka',     0, 1000,  60.00), ('inside_dhaka',  1000, 3000,  80.00), ('inside_dhaka',  3000, NULL, 120.00),
  ('dhaka_suburb',     0, 1000, 100.00), ('dhaka_suburb',  1000, 3000, 120.00), ('dhaka_suburb',  3000, NULL, 160.00),
  ('outside_dhaka',    0, 1000, 120.00), ('outside_dhaka', 1000, 3000, 150.00), ('outside_dhaka', 3000, NULL, 200.00)
) AS r(zone_code, min_g, max_g, fee) ON r.zone_code = z.code;

INSERT INTO division (name, name_bn) VALUES
  ('Barishal',   'বরিশাল'),
  ('Chattogram', 'চট্টগ্রাম'),
  ('Dhaka',      'ঢাকা'),
  ('Khulna',     'খুলনা'),
  ('Mymensingh', 'ময়মনসিংহ'),
  ('Rajshahi',   'রাজশাহী'),
  ('Rangpur',    'রংপুর'),
  ('Sylhet',     'সিলেট');

-- All 64 districts. Dhaka = inside_dhaka, Gazipur & Narayanganj = dhaka_suburb, rest = outside_dhaka.
-- Dhaka-district upazilas such as Savar or Keraniganj can be set to dhaka_suburb on the area table.
INSERT INTO district (division_id, name, shipping_zone_id)
SELECT dv.id, d.name,
       (SELECT id FROM shipping_zone WHERE code =
          CASE WHEN d.name = 'Dhaka' THEN 'inside_dhaka'
               WHEN d.name IN ('Gazipur', 'Narayanganj') THEN 'dhaka_suburb'
               ELSE 'outside_dhaka' END)
FROM (VALUES
  ('Barishal', 'Barguna'), ('Barishal', 'Barishal'), ('Barishal', 'Bhola'), ('Barishal', 'Jhalokati'),
  ('Barishal', 'Patuakhali'), ('Barishal', 'Pirojpur'),
  ('Chattogram', 'Bandarban'), ('Chattogram', 'Brahmanbaria'), ('Chattogram', 'Chandpur'),
  ('Chattogram', 'Chattogram'), ('Chattogram', 'Cox''s Bazar'), ('Chattogram', 'Cumilla'),
  ('Chattogram', 'Feni'), ('Chattogram', 'Khagrachhari'), ('Chattogram', 'Lakshmipur'),
  ('Chattogram', 'Noakhali'), ('Chattogram', 'Rangamati'),
  ('Dhaka', 'Dhaka'), ('Dhaka', 'Faridpur'), ('Dhaka', 'Gazipur'), ('Dhaka', 'Gopalganj'),
  ('Dhaka', 'Kishoreganj'), ('Dhaka', 'Madaripur'), ('Dhaka', 'Manikganj'), ('Dhaka', 'Munshiganj'),
  ('Dhaka', 'Narayanganj'), ('Dhaka', 'Narsingdi'), ('Dhaka', 'Rajbari'), ('Dhaka', 'Shariatpur'),
  ('Dhaka', 'Tangail'),
  ('Khulna', 'Bagerhat'), ('Khulna', 'Chuadanga'), ('Khulna', 'Jashore'), ('Khulna', 'Jhenaidah'),
  ('Khulna', 'Khulna'), ('Khulna', 'Kushtia'), ('Khulna', 'Magura'), ('Khulna', 'Meherpur'),
  ('Khulna', 'Narail'), ('Khulna', 'Satkhira'),
  ('Mymensingh', 'Jamalpur'), ('Mymensingh', 'Mymensingh'), ('Mymensingh', 'Netrokona'),
  ('Mymensingh', 'Sherpur'),
  ('Rajshahi', 'Bogura'), ('Rajshahi', 'Chapainawabganj'), ('Rajshahi', 'Joypurhat'),
  ('Rajshahi', 'Naogaon'), ('Rajshahi', 'Natore'), ('Rajshahi', 'Pabna'), ('Rajshahi', 'Rajshahi'),
  ('Rajshahi', 'Sirajganj'),
  ('Rangpur', 'Dinajpur'), ('Rangpur', 'Gaibandha'), ('Rangpur', 'Kurigram'), ('Rangpur', 'Lalmonirhat'),
  ('Rangpur', 'Nilphamari'), ('Rangpur', 'Panchagarh'), ('Rangpur', 'Rangpur'), ('Rangpur', 'Thakurgaon'),
  ('Sylhet', 'Habiganj'), ('Sylhet', 'Moulvibazar'), ('Sylhet', 'Sunamganj'), ('Sylhet', 'Sylhet')
) AS d(division, name)
JOIN division dv ON dv.name = d.division;

INSERT INTO payment_method (code, name, method_type, sort_order) VALUES
  ('cod',           'Cash on Delivery', 'cod',           1),
  ('bkash',         'bKash',            'mobile_wallet', 2),
  ('nagad',         'Nagad',            'mobile_wallet', 3),
  ('rocket',        'Rocket',           'mobile_wallet', 4),
  ('sslcommerz',    'Card / Online',    'card_gateway',  5),
  ('bank_transfer', 'Bank Transfer',    'bank',          6);

INSERT INTO courier (code, name) VALUES
  ('steadfast', 'Steadfast Courier'),
  ('pathao',    'Pathao Courier'),
  ('redx',      'RedX'),
  ('paperfly',  'Paperfly'),
  ('sundarban', 'Sundarban Courier'),
  ('own_rider', 'Own Delivery Rider');

INSERT INTO site_setting (key, value) VALUES
  ('store',     '{"name": "ThinkCart", "hotline": null, "whatsapp": null, "email": null}'),
  ('checkout',  '{"guest_checkout": true, "otp_required": false, "advance_delivery_fee_outside_dhaka": false}'),
  ('shipping',  '{"default_zone_code": "outside_dhaka"}'),
  ('inventory', '{"reserve_on_status": "confirmed", "deduct_on_status": "shipped"}');

COMMIT;
