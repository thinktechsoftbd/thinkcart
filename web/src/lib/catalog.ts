import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { isMockMode } from "./config";
import { ApiError, erp, query } from "./erp";
import { site as mockSite } from "./mock/data";
import { mockCategories, mockHome, mockProduct, mockProducts, mockRelated, mockReviews } from "./mock/catalog";
import type { Category, Collection, HomePage, Paged, ProductCard, ProductDetail, ProductQuery, Review, SiteInfo } from "./types";

// Public catalogue reads. Shared by every visitor, so they are cached ('use cache') and can be part
// of the prerendered page shell. Mutations and per-customer data live in store.ts.

const emptyHome: HomePage = {
  heroBanners: [],
  sideBanners: [],
  featuredCategories: [],
  topSelling: [],
  featuredBrands: [],
  collections: [],
  testimonials: [],
};

async function orFallback<T>(load: () => Promise<T>, fallback: T, what: string): Promise<T> {
  try {
    return await load();
  } catch (error) {
    unstable_rethrow(error);
    console.error(`[thinkcart] ${what} failed:`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

export async function getSite(): Promise<SiteInfo> {
  "use cache";
  cacheLife("hours");
  cacheTag("site");
  if (isMockMode) return mockSite;
  return orFallback(() => erp<SiteInfo>("/site"), { ...mockSite, hotline: null, whatsapp: null }, "site info");
}

export async function getHome(): Promise<HomePage> {
  "use cache";
  cacheLife("minutes");
  cacheTag("home");
  if (isMockMode) return mockHome();
  return orFallback(() => erp<HomePage>("/home"), emptyHome, "home page");
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  if (isMockMode) return mockCategories();
  return orFallback(() => erp<Category[]>("/categories"), [], "categories");
}

export async function getProducts(q: ProductQuery): Promise<Paged<ProductCard>> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  if (isMockMode) return mockProducts(q);
  const empty = { items: [], totalCount: 0, limit: q.limit ?? 24, offset: q.offset ?? 0 };
  return orFallback(() => erp<Paged<ProductCard>>(`/products${query({ ...q })}`), empty, "product list");
}

/** The product, or null when it doesn't exist or isn't published. */
export async function getProduct(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`product:${slug}`);
  if (isMockMode) return mockProduct(slug);
  try {
    return await erp<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getRelatedProducts(slug: string): Promise<ProductCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`product:${slug}`);
  if (isMockMode) return mockRelated(slug);
  return orFallback(() => erp<ProductCard[]>(`/products/${encodeURIComponent(slug)}/related?limit=12`), [], "related products");
}

export async function getReviews(slug: string): Promise<Paged<Review>> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`reviews:${slug}`);
  if (isMockMode) return mockReviews(slug);
  const empty = { items: [], totalCount: 0, limit: 10, offset: 0 };
  return orFallback(() => erp<Paged<Review>>(`/products/${encodeURIComponent(slug)}/reviews?limit=10`), empty, "reviews");
}

export async function getCollection(slug: string): Promise<Collection | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`collection:${slug}`);
  if (isMockMode) return mockHome().collections.find((c) => c.slug === slug) ?? null;
  try {
    return await erp<Collection>(`/collections/${encodeURIComponent(slug)}?limit=48`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    unstable_rethrow(error);
    console.error("[thinkcart] collection failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** Slugs to prerender at build time. Cache Components needs at least one. */
export async function getProductSlugsToPrerender(): Promise<string[]> {
  const home = await getHome();
  const slugs = home.topSelling.map((p) => p.slug);
  return slugs.length ? slugs : ["__none__"];
}
