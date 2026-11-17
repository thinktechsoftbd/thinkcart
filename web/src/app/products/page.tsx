import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCategories, getCollection, getProducts } from "@/lib/catalog";
import type { ProductQuery } from "@/lib/types";
import { ProductGrid } from "@/components/product/ProductCard";
import { SortSelect } from "@/components/product/SortSelect";

export const metadata: Metadata = { title: "Shop all products" };

const PAGE_SIZE = 20;

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <div className="container-tc py-6">
      <Suspense fallback={<ListingSkeleton />}>
        <Listing searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || undefined;

async function Listing({ searchParams }: { searchParams: PageProps<"/products">["searchParams"] }) {
  const params = await searchParams;
  const page = Math.max(1, Number(one(params.page)) || 1);
  const collectionSlug = one(params.collection);
  const q: ProductQuery = {
    search: one(params.search),
    category: one(params.category),
    brand: one(params.brand),
    tag: one(params.tag),
    sort: (one(params.sort) as ProductQuery["sort"]) ?? "featured",
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  };

  const [categories, collection] = await Promise.all([getCategories(), collectionSlug ? getCollection(collectionSlug) : null]);
  const result = collection
    ? { items: collection.products, totalCount: collection.products.length, limit: collection.products.length, offset: 0 }
    : await getProducts(q);
  const category = categories.find((c) => c.slug === q.category);
  const title = collection?.name ?? (q.search ? `Results for “${q.search}”` : category?.name ?? (q.tag === "offer" ? "Offer zone" : "All products"));
  const pages = Math.ceil(result.totalCount / PAGE_SIZE);

  const href = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, ...patch })) {
      const v = Array.isArray(value) ? value[0] : value;
      if (v) next.set(key, v);
    }
    return `/products?${next.toString()}`;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
      <aside className="hidden lg:block">
        <div className="card sticky top-44 p-4">
          <h2 className="mb-3 text-sm font-bold tracking-wide text-zinc-500 uppercase">Categories</h2>
          <ul className="space-y-0.5 text-sm">
            <li>
              <Link href="/products" className={`block rounded-lg px-3 py-2 ${!q.category ? "bg-brand-50 font-semibold text-brand-800" : "text-zinc-700 hover:bg-zinc-50"}`}>
                All products
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.categoryId}>
                <Link
                  href={`/products?category=${c.slug}`}
                  className={`block rounded-lg px-3 py-2 ${q.category === c.slug ? "bg-brand-50 font-semibold text-brand-800" : "text-zinc-700 hover:bg-zinc-50"}`}
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">{title}</h1>
            <p className="mt-1 text-sm text-zinc-500">{result.totalCount} products</p>
          </div>
          {!collection && <SortSelect value={q.sort ?? "featured"} />}
        </div>

        {result.items.length === 0 ? (
          <div className="card p-10 text-center text-zinc-600">
            <p className="font-medium">No products found.</p>
            <Link href="/products" className="btn-primary mt-4">Browse all products</Link>
          </div>
        ) : (
          <ProductGrid products={result.items} />
        )}

        {pages > 1 && (
          <nav className="mt-8 flex justify-center gap-2" aria-label="Pagination">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={href({ page: String(n) })} className={`grid h-10 w-10 place-items-center rounded-lg border text-sm font-semibold ${n === page ? "border-brand-700 bg-brand-700 text-white" : "border-zinc-300 bg-white text-zinc-700 hover:border-brand-600"}`}>
                {n}
              </Link>
            ))}
          </nav>
        )}
      </section>
    </div>
  );
}

function ListingSkeleton() {
  return (
    <div className="grid animate-pulse grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="aspect-[3/4] rounded-2xl bg-zinc-200" />
      ))}
    </div>
  );
}
