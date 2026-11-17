// Shapes of the ThinkCart Storefront API (docs/api-contract.md).

export type Paged<T> = { items: T[]; totalCount: number; limit: number; offset: number };

export type Badge = { name: string; slug: string; color: string | null };

export type ProductCard = {
  productId: number;
  slug: string;
  name: string;
  nameLocal: string | null;
  imageUrl: string | null;
  brandName: string | null;
  defaultVariantId: number;
  variantTitle: string;
  variantCount: number;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number | null;
  inStock: boolean;
  badges: Badge[];
  averageRating: number | null;
  reviewCount: number;
};

export type Category = {
  categoryId: number;
  parentId: number | null;
  slug: string;
  name: string;
  nameLocal: string | null;
  imageUrl: string | null;
  iconUrl: string | null;
  isFeatured: boolean;
  children: Category[];
};

export type Brand = { brandId: number; slug: string; name: string; logoUrl: string | null; isFeatured: boolean };

export type Banner = {
  bannerId: number;
  title: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  placement: "home_hero" | "home_middle" | "category_top" | "popup";
};

export type Testimonial = { name: string; designation: string | null; message: string; photoUrl: string | null };

export type Collection = {
  collectionId: number;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  products: ProductCard[];
};

export type SiteInfo = {
  name: string;
  hotline: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  social: { facebook: string | null; instagram: string | null; youtube: string | null; tiktok: string | null };
  guestCheckout: boolean;
  otpRequired: boolean;
};

export type HomePage = {
  heroBanners: Banner[];
  sideBanners: Banner[];
  featuredCategories: Category[];
  topSelling: ProductCard[];
  featuredBrands: Brand[];
  collections: Collection[];
  testimonials: Testimonial[];
};

export type ProductVariant = {
  variantId: number;
  productId: number;
  sku: string;
  title: string;
  packSize: number | null;
  packUnit: string | null;
  weightG: number;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number | null;
  inStock: boolean;
  availableQuantity: number;
  minOrderQty: number;
  maxOrderQty: number | null;
  isDefault: boolean;
  imageUrl: string | null;
};

export type ProductDetail = {
  productId: number;
  objectId: string;
  slug: string;
  name: string;
  nameLocal: string | null;
  shortDescription: string | null;
  description: string | null;
  videoUrl: string | null;
  countryOfOrigin: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  brand: Brand | null;
  category: { categoryId: number; slug: string; name: string } | null;
  breadcrumbs: { name: string; slug: string }[];
  images: { url: string; altText: string | null; variantId: number | null }[];
  variants: ProductVariant[];
  badges: Badge[];
  rating: {
    average: number | null;
    count: number;
    recommendedCount: number;
    stars: { rating: 1 | 2 | 3 | 4 | 5; count: number }[];
  };
  frequentlyBoughtTogether: ProductCard[];
};

export type Review = {
  reviewId: string;
  reviewerName: string;
  rating: number;
  isRecommended: boolean | null;
  comment: string | null;
  images: string[];
  isVerifiedPurchase: boolean;
  createdAt: string;
};

export type ReviewCreate = {
  reviewerName: string;
  reviewerEmail?: string;
  rating: number;
  isRecommended?: boolean;
  comment: string;
  imageUrls?: string[];
};

export type CartItem = {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  variantTitle: string;
  imageUrl: string | null;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  lineTotal: number;
  availableQuantity: number;
  inStock: boolean;
  maxOrderQty: number | null;
};

export type Cart = { cartId: string; items: CartItem[]; itemCount: number; subtotal: number };

export type PaymentMethod = { code: string; name: string; methodType: "cod" | "mobile_wallet" | "card_gateway" | "bank" };

export type CheckoutOptions = {
  paymentMethods: PaymentMethod[];
  shippingZones: { zoneId: number; code: string; name: string; minDeliveryDays: number | null; maxDeliveryDays: number | null }[];
  defaultZoneCode: string;
};

export type DistrictOption = {
  districtId: number;
  name: string;
  nameBn: string | null;
  divisionName: string;
  shippingZoneId: number | null;
};

export type AreaOption = { areaId: number; name: string; nameBn: string | null; shippingZoneId: number | null };

export type CheckoutQuote = {
  items: CartItem[];
  subtotal: number;
  couponCode: string | null;
  couponDiscount: number;
  couponMessage: string | null;
  shippingZone: { zoneId: number; code: string; name: string };
  shippingFee: number;
  totalWeightG: number;
  grandTotal: number;
};

export type PlaceOrderRequest = {
  cartId: string;
  customerName: string;
  phone: string;
  email?: string;
  districtId: number;
  areaId?: number;
  address: string;
  note?: string;
  paymentMethodCode: string;
  couponCode?: string;
};

export type OrderPlaced = {
  orderNumber: string;
  objectId: string;
  status: string;
  paymentMethodCode: string;
  grandTotal: number;
};

export type CustomerProfile = {
  customerId: string;
  fullName: string;
  mobile: string;
  email: string | null;
  gender: "male" | "female" | "other" | null;
  dateOfBirth: string | null;
  registeredAt: string | null;
};

export type AuthResponse = {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  customer: CustomerProfile;
};

export type OrderSummary = {
  orderNumber: string;
  placedAt: string;
  status: string;
  paymentStatus: string;
  paymentMethodCode: string;
  itemCount: number;
  grandTotal: number;
};

export type OrderDetail = OrderSummary & {
  items: {
    productName: string;
    variantTitle: string;
    sku: string;
    slug: string | null;
    imageUrl: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  couponDiscount: number;
  manualDiscount: number;
  shippingFee: number;
  paidAmount: number;
  shipping: { name: string; phone: string; address: string; districtName: string; areaName: string | null };
  timeline: { status: string; at: string; note: string | null }[];
  shipments: { courierName: string; trackingCode: string | null; status: string; trackingUrl: string | null }[];
};

export type AccountDashboard = {
  profile: CustomerProfile;
  stats: {
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalSpent: number;
    wishlistCount: number;
  };
  recentOrders: OrderSummary[];
};

export type Address = {
  addressId: string;
  label: string | null;
  recipientName: string;
  recipientPhone: string;
  districtId: number;
  districtName: string;
  areaId: number | null;
  areaName: string | null;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  isDefault: boolean;
};

export type AddressUpsert = {
  label?: string;
  recipientName: string;
  recipientPhone: string;
  districtId: number;
  areaId?: number;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  isDefault?: boolean;
};

export type ProductQuery = {
  search?: string;
  category?: string;
  brand?: string;
  tag?: string;
  sort?: "featured" | "newest" | "price_asc" | "price_desc" | "best_selling" | "name";
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
  offset?: number;
};

/** Result of a server action: the value, or a message to show. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string; code?: string };
