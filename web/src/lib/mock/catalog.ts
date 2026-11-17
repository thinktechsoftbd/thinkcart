import type {
  Category,
  Collection,
  HomePage,
  Paged,
  ProductCard,
  ProductDetail,
  ProductQuery,
  ProductVariant,
  Review,
} from "../types";
import { badges, banners, brands, categories, products, reviewSeed, testimonials, type MockProduct, type MockVariant } from "./data";

const discount = (price: number, compareAt: number | null) =>
  compareAt && compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : null;

function ratingOf(product: MockProduct) {
  const reviews = reviewSeed[product.slug] ?? [];
  const count = reviews.length;
  const average = count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : null;
  return { reviews, count, average };
}

export function variantById(variantId: number): { product: MockProduct; variant: MockVariant } | null {
  for (const product of products) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) return { product, variant };
  }
  return null;
}

export function toCard(product: MockProduct): ProductCard {
  const variant = product.variants[0];
  const { count, average } = ratingOf(product);
  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    nameLocal: product.nameLocal,
    imageUrl: `/art/${product.art}.svg`,
    brandName: brands.find((b) => b.brandId === product.brandId)?.name ?? null,
    defaultVariantId: variant.id,
    variantTitle: variant.title,
    variantCount: product.variants.length,
    price: variant.price,
    compareAtPrice: variant.compareAt && variant.compareAt > variant.price ? variant.compareAt : null,
    discountPercent: discount(variant.price, variant.compareAt),
    inStock: product.variants.some((v) => v.stock > 0),
    badges: product.badges.map((slug) => badges[slug]).filter(Boolean),
    averageRating: average,
    reviewCount: count,
  };
}

function toVariant(variant: MockVariant, index: number): ProductVariant {
  return {
    variantId: variant.id,
    productId: variant.productId,
    sku: variant.sku,
    title: variant.title,
    packSize: variant.packSize,
    packUnit: variant.packUnit,
    weightG: variant.weightG,
    price: variant.price,
    compareAtPrice: variant.compareAt && variant.compareAt > variant.price ? variant.compareAt : null,
    discountPercent: discount(variant.price, variant.compareAt),
    inStock: variant.stock > 0,
    availableQuantity: variant.stock,
    minOrderQty: 1,
    maxOrderQty: 10,
    isDefault: index === 0,
    imageUrl: null,
  };
}

const bySlug = (slug: string) => products.find((p) => p.slug === slug) ?? null;

export function mockHome(): HomePage {
  const collection = (collectionId: number, slug: string, name: string, list: MockProduct[]): Collection => ({
    collectionId,
    slug,
    name,
    description: null,
    imageUrl: null,
    products: list.slice(0, 10).map(toCard),
  });
  const inCategory = (...slugs: string[]) => products.filter((p) => slugs.includes(p.category));
  return {
    heroBanners: banners.filter((b) => b.placement === "home_hero"),
    sideBanners: banners.filter((b) => b.placement === "home_middle"),
    featuredCategories: categories.filter((c) => c.isFeatured),
    topSelling: [...products].sort((a, b) => b.sold - a.sold).slice(0, 8).map(toCard),
    featuredBrands: brands.filter((b) => b.isFeatured),
    collections: [
      collection(1, "pure-honey", "Pure Honey", inCategory("honey")),
      collection(2, "premium-dates", "Premium Dates", inCategory("dates", "nuts-seeds")),
      collection(3, "cooking-essentials", "Cooking Essentials", inCategory("oil-ghee", "spices", "rice", "flours-lentils")),
      collection(4, "organic-picks", "Organic Picks", products.filter((p) => p.badges.includes("organic"))),
    ],
    testimonials,
  };
}

export function mockCategories(): Category[] {
  return categories;
}

export function mockProducts(q: ProductQuery): Paged<ProductCard> {
  const term = q.search?.trim().toLowerCase();
  let list = products.filter((p) => {
    if (q.category && p.category !== q.category) return false;
    if (q.brand && brands.find((b) => b.brandId === p.brandId)?.slug !== q.brand) return false;
    if (q.tag && !p.badges.includes(q.tag)) return false;
    if (term && !`${p.name} ${p.nameLocal ?? ""} ${p.short}`.toLowerCase().includes(term)) return false;
    const price = p.variants[0].price;
    if (q.minPrice !== undefined && price < q.minPrice) return false;
    if (q.maxPrice !== undefined && price > q.maxPrice) return false;
    return true;
  });
  const sorters: Record<string, (a: MockProduct, b: MockProduct) => number> = {
    price_asc: (a, b) => a.variants[0].price - b.variants[0].price,
    price_desc: (a, b) => b.variants[0].price - a.variants[0].price,
    best_selling: (a, b) => b.sold - a.sold,
    newest: (a, b) => b.id - a.id,
    name: (a, b) => a.name.localeCompare(b.name),
    featured: (a, b) => Number(b.featured) - Number(a.featured) || b.sold - a.sold,
  };
  list = [...list].sort(sorters[q.sort ?? "featured"] ?? sorters.featured);
  const limit = q.limit ?? 24;
  const offset = q.offset ?? 0;
  return { items: list.slice(offset, offset + limit).map(toCard), totalCount: list.length, limit, offset };
}

export function mockProduct(slug: string): ProductDetail | null {
  const product = bySlug(slug);
  if (!product) return null;
  const category = categories.find((c) => c.slug === product.category)!;
  const brand = brands.find((b) => b.brandId === product.brandId) ?? null;
  const { reviews, count, average } = ratingOf(product);
  return {
    productId: product.id,
    objectId: `00000000-0000-4000-8000-${String(product.id).padStart(12, "0")}`,
    slug: product.slug,
    name: product.name,
    nameLocal: product.nameLocal,
    shortDescription: product.short,
    description: product.description,
    videoUrl: product.videoUrl,
    countryOfOrigin: product.origin,
    metaTitle: null,
    metaDescription: product.short,
    brand,
    category: { categoryId: category.categoryId, slug: category.slug, name: category.name },
    breadcrumbs: [{ name: category.name, slug: category.slug }],
    images: [
      { url: `/art/${product.art}.svg`, altText: product.name, variantId: null },
      { url: `/art/${product.category}.svg`, altText: category.name, variantId: null },
    ],
    variants: product.variants.map(toVariant),
    badges: product.badges.map((s) => badges[s]).filter(Boolean),
    rating: {
      average,
      count,
      recommendedCount: reviews.filter((r) => r.isRecommended).length,
      stars: ([5, 4, 3, 2, 1] as const).map((rating) => ({ rating, count: reviews.filter((r) => r.rating === rating).length })),
    },
    frequentlyBoughtTogether: product.together.map(bySlug).filter((p): p is MockProduct => !!p).map(toCard),
  };
}

export function mockRelated(slug: string, limit = 12): ProductCard[] {
  const product = bySlug(slug);
  if (!product) return [];
  const picked = new Map<number, MockProduct>();
  for (const s of product.related) {
    const p = bySlug(s);
    if (p) picked.set(p.id, p);
  }
  for (const p of products) if (p.category === product.category && p.id !== product.id) picked.set(p.id, p);
  return [...picked.values()].slice(0, limit).map(toCard);
}

/** Approved reviews only; reviews submitted in mock mode wait for moderation like the real API. */
export function mockReviews(slug: string, limit = 10, offset = 0): Paged<Review> {
  const all = reviewSeed[slug] ?? [];
  return { items: all.slice(offset, offset + limit), totalCount: all.length, limit, offset };
}

export function mockRecommendations(variantIds: number[], limit = 8): ProductCard[] {
  const inCart = new Set(variantIds.map((id) => variantById(id)?.product.id));
  const picks = new Map<number, MockProduct>();
  for (const id of variantIds) {
    const hit = variantById(id);
    if (!hit) continue;
    for (const s of [...hit.product.together, ...hit.product.related]) {
      const p = bySlug(s);
      if (p && !inCart.has(p.id)) picks.set(p.id, p);
    }
  }
  if (picks.size < limit) {
    for (const p of [...products].sort((a, b) => b.sold - a.sold)) if (!inCart.has(p.id)) picks.set(p.id, p);
  }
  return [...picks.values()].slice(0, limit).map(toCard);
}
