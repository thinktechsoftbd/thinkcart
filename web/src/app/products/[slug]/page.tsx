import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProduct, getProductSlugsToPrerender, getRelatedProducts, getReviews, getSite } from "@/lib/catalog";
import { SectionHeader } from "@/components/home/SectionHeader";
import { FrequentlyBought } from "@/components/product/FrequentlyBought";
import { Gallery } from "@/components/product/Gallery";
import { ProductGrid } from "@/components/product/ProductCard";
import { ProductTabs } from "@/components/product/ProductTabs";
import { PurchasePanel } from "@/components/product/PurchasePanel";
import { ChevronRightIcon } from "@/components/ui/Icons";

export async function generateStaticParams() {
  return (await getProductSlugsToPrerender()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.metaTitle ?? product.name,
    description: product.metaDescription ?? product.shortDescription ?? undefined,
    openGraph: { images: product.images[0]?.url ? [product.images[0].url] : [] },
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const [related, reviews, site] = await Promise.all([getRelatedProducts(slug), getReviews(slug), getSite()]);

  return (
    <div className="container-tc space-y-8 py-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-zinc-500">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <ChevronRightIcon size={14} />
        <Link href="/products" className="hover:text-brand-700">Products</Link>
        {product.breadcrumbs.map((crumb) => (
          <span key={crumb.slug} className="flex items-center gap-1">
            <ChevronRightIcon size={14} />
            <Link href={`/products?category=${crumb.slug}`} className="hover:text-brand-700">{crumb.name}</Link>
          </span>
        ))}
        <ChevronRightIcon size={14} />
        <span className="text-zinc-800">{product.name}</span>
      </nav>

      <div className="card grid gap-8 p-4 sm:p-6 lg:grid-cols-2 lg:gap-12">
        <Gallery images={product.images} name={product.name} />
        <PurchasePanel product={product} whatsapp={site.whatsapp} hotline={site.hotline} />
      </div>

      {product.frequentlyBoughtTogether.length > 0 && <FrequentlyBought product={product} others={product.frequentlyBoughtTogether} />}

      <ProductTabs product={product} reviews={reviews} />

      {related.length > 0 && (
        <section>
          <SectionHeader title="Related products" href={product.category ? `/products?category=${product.category.slug}` : "/products"} linkLabel="More products" />
          <ProductGrid products={related.slice(0, 10)} />
        </section>
      )}
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-tc animate-pulse space-y-8 py-6">
      <div className="h-4 w-64 rounded bg-zinc-200" />
      <div className="card grid gap-8 p-6 lg:grid-cols-2">
        <div className="aspect-square rounded-2xl bg-zinc-100" />
        <div className="space-y-4">
          <div className="h-8 w-3/4 rounded bg-zinc-200" />
          <div className="h-6 w-1/3 rounded bg-zinc-200" />
          <div className="h-20 rounded bg-zinc-100" />
          <div className="h-12 rounded bg-zinc-200" />
        </div>
      </div>
    </div>
  );
}
