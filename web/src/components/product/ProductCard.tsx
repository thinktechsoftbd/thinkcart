import Link from "next/link";
import { money, withVariant } from "@/lib/format";
import type { ProductCard as Card } from "@/lib/types";
import { StarIcon } from "@/components/ui/Icons";
import { AddToCartButton } from "./AddToCartButton";
import { ProductImage } from "./ProductImage";

export function ProductCard({ product }: { product: Card }) {
  const badge = product.badges[0];
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-zinc-200/70">
      <div className="absolute top-2.5 left-2.5 z-10 flex flex-col items-start gap-1">
        {badge && (
          <span className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-white" style={{ backgroundColor: badge.color ?? "#15834f" }}>
            {badge.name}
          </span>
        )}
        {product.discountPercent ? (
          <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">Save {product.discountPercent}%</span>
        ) : null}
      </div>

      <Link href={`/products/${product.slug}`} className="block aspect-square bg-zinc-50 p-4" prefetch={false}>
        <ProductImage src={product.imageUrl} alt={product.name} className="h-full w-full transition duration-300 group-hover:scale-105" />
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <Link href={`/products/${product.slug}`} className="line-clamp-2 min-h-10 text-sm font-medium leading-5 text-zinc-800 hover:text-brand-700" prefetch={false}>
          {product.variantCount === 1 ? withVariant(product.name, product.variantTitle) : product.name}
        </Link>
        {product.reviewCount > 0 && product.averageRating !== null && (
          <div className="flex items-center gap-1 text-xs text-zinc-500">
            <StarIcon size={13} className="text-amber-400" />
            {product.averageRating.toFixed(1)} <span>({product.reviewCount})</span>
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2">
          <span className="text-base font-bold text-brand-800">{money(product.price)}</span>
          {product.compareAtPrice ? <span className="text-sm text-zinc-400 line-through">{money(product.compareAtPrice)}</span> : null}
          {product.variantCount > 1 && <span className="text-xs text-zinc-500">· {product.variantTitle}</span>}
        </div>
        <AddToCartButton variantId={product.defaultVariantId} name={product.name} inStock={product.inStock} />
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Card[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((product) => (
        <ProductCard key={product.productId} product={product} />
      ))}
    </div>
  );
}
