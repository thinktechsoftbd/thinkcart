/* eslint-disable @next/next/no-img-element -- category and banner art comes from the ERP file store */
import Link from "next/link";
import { getHome } from "@/lib/catalog";
import { ProductGrid } from "@/components/product/ProductCard";
import { HeroSlider } from "@/components/home/HeroSlider";
import { Rail } from "@/components/home/Rail";
import { SectionHeader } from "@/components/home/SectionHeader";
import { LeafIcon } from "@/components/ui/Icons";

export default async function HomePage() {
  const home = await getHome();

  return (
    <div className="space-y-12 pb-4 sm:space-y-14">
      <section className="container-tc pt-5">
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <HeroSlider banners={home.heroBanners} />
          <div className="hidden grid-rows-2 gap-4 lg:grid">
            {home.sideBanners.slice(0, 2).map((banner) => (
              <Link key={banner.bannerId} href={banner.linkUrl ?? "/products"} className="relative overflow-hidden rounded-2xl bg-brand-50">
                <img src={banner.imageUrl} alt={banner.title ?? ""} className="absolute inset-0 h-full w-full object-cover transition duration-500 hover:scale-105" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {home.featuredCategories.length > 0 && (
        <section className="container-tc">
          <h2 className="mb-5 text-center text-xl font-bold text-zinc-900 sm:text-2xl">Featured categories</h2>
          <Rail label="Featured categories">
            {home.featuredCategories.map((category) => (
              <Link
                key={category.categoryId}
                href={`/products?category=${category.slug}`}
                className="group flex w-28 shrink-0 snap-start flex-col items-center gap-2 sm:w-36"
              >
                <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm transition group-hover:border-brand-400 group-hover:shadow-md">
                  {category.imageUrl ? (
                    <img src={category.imageUrl} alt="" className="h-full w-full object-contain transition group-hover:scale-105" />
                  ) : (
                    <LeafIcon size={40} className="text-brand-400" />
                  )}
                </span>
                <span className="text-center text-sm font-medium text-zinc-800 group-hover:text-brand-700">{category.name}</span>
              </Link>
            ))}
          </Rail>
        </section>
      )}

      {home.topSelling.length > 0 && (
        <section className="container-tc">
          <SectionHeader title="Top selling products" href="/products?sort=best_selling" />
          <ProductGrid products={home.topSelling.slice(0, 10)} />
        </section>
      )}

      {home.featuredBrands.length > 0 && (
        <section className="bg-white py-10">
          <div className="container-tc">
            <SectionHeader title="Our brands" />
            <Rail label="Brands">
              {home.featuredBrands.map((brand) => (
                <Link
                  key={brand.brandId}
                  href={`/products?brand=${brand.slug}`}
                  className="flex h-24 w-44 shrink-0 snap-start items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-50 px-4 text-center font-semibold text-brand-800 transition hover:border-brand-400 hover:bg-brand-50"
                >
                  {brand.logoUrl ? <img src={brand.logoUrl} alt={brand.name} className="max-h-14 object-contain" /> : brand.name}
                </Link>
              ))}
            </Rail>
          </div>
        </section>
      )}

      {home.collections.map((collection) =>
        collection.products.length === 0 ? null : (
          <section key={collection.collectionId} className="container-tc">
            <SectionHeader title={collection.name} href={`/products?collection=${collection.slug}`} />
            <ProductGrid products={collection.products} />
          </section>
        ),
      )}

      {home.testimonials.length > 0 && (
        <section className="bg-brand-50 py-12">
          <div className="container-tc">
            <h2 className="mb-2 text-center text-xl font-bold text-zinc-900 sm:text-2xl">What our customers say</h2>
            <p className="mb-8 text-center text-sm text-zinc-600">Real words from families who shop with ThinkCart</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {home.testimonials.map((t) => (
                <figure key={t.name} className="card flex flex-col p-5">
                  <svg width="28" height="28" viewBox="0 0 24 24" className="mb-3 fill-accent-400" aria-hidden="true">
                    <path d="M7 17h3l2-4V7H6v6h3zm7 0h3l2-4V7h-6v6h3z" />
                  </svg>
                  <blockquote className="flex-1 text-sm leading-6 text-zinc-700">{t.message}</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-700 font-semibold text-white">{t.name.charAt(0)}</span>
                    <span>
                      <span className="block text-sm font-semibold text-zinc-900">{t.name}</span>
                      {t.designation && <span className="block text-xs text-zinc-500">{t.designation}</span>}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
