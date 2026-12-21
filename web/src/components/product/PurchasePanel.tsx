"use client";

import Link from "next/link";
import { useState } from "react";
import { toggleWishlistAction } from "@/lib/actions";
import { money, withPackLabel } from "@/lib/format";
import type { ProductDetail } from "@/lib/types";
import { useCart } from "@/components/cart/CartProvider";
import { HeartIcon, PhoneIcon, StarIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { AddToCartButton } from "./AddToCartButton";

export function PurchasePanel({ product, whatsapp, hotline }: { product: ProductDetail; whatsapp: string | null; hotline: string | null }) {
  const [quantity, setQuantity] = useState(product.minOrderQty);
  const [saved, setSaved] = useState(false);
  const { notify } = useCart();
  const max = Math.max(1, Math.min(product.maxOrderQty ?? 99, product.availableQuantity || 99));
  const title = withPackLabel(product.name, product.packLabel);

  const whatsappText = encodeURIComponent(`Hello ThinkCart, I'd like to order: ${title} (SKU ${product.sku}) × ${quantity}`);

  async function toggleWishlist() {
    const result = await toggleWishlistAction(product.productId, !saved);
    if (result.ok) {
      setSaved(!saved);
      notify(saved ? "Removed from wishlist" : "Saved to your wishlist");
    } else notify(result.error, "error");
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        {product.badges.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {product.badges.map((b) => (
              <span key={b.slug} className="rounded-md px-2 py-0.5 text-xs font-semibold text-white" style={{ backgroundColor: b.color ?? "#15834f" }}>
                {b.name}
              </span>
            ))}
          </div>
        )}
        <h1 className="text-2xl font-bold text-zinc-900 sm:text-3xl">
          {product.name}
        </h1>
        {product.packLabel && <p className="mt-1 text-sm font-medium text-zinc-600">Pack size: {product.packLabel}</p>}
        {product.nameLocal && <p className="mt-1 font-bangla text-zinc-500">{product.nameLocal}</p>}
        <a href="#reviews" className="mt-2 inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-brand-700">
          <span className="flex text-amber-400">
            {[1, 2, 3, 4, 5].map((n) => (
              <StarIcon key={n} size={15} filled={n <= Math.round(product.rating.average ?? 0)} />
            ))}
          </span>
          {product.rating.count > 0
            ? `${product.rating.average?.toFixed(1)} (${product.rating.count} review${product.rating.count === 1 ? "" : "s"})`
            : "No reviews yet"}
        </a>
      </div>

      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-3xl font-bold text-brand-800">{money(product.price)}</span>
        {product.compareAtPrice && <span className="text-lg text-zinc-400 line-through">{money(product.compareAtPrice)}</span>}
        {product.discountPercent && (
          <span className="rounded-md bg-rose-50 px-2 py-0.5 text-sm font-semibold text-rose-700">Save {product.discountPercent}%</span>
        )}
      </div>

      {product.shortDescription && <p className="leading-7 text-zinc-600">{product.shortDescription}</p>}

      <div className="flex flex-wrap items-center gap-4">
        <span className="text-sm font-semibold text-zinc-800">Quantity</span>
        <QuantityStepper value={quantity} onChange={setQuantity} min={product.minOrderQty} max={max} />
        <span className={`text-sm font-medium ${product.inStock ? "text-brand-700" : "text-rose-600"}`}>
          {product.inStock ? "In stock" : "Out of stock"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <AddToCartButton productId={product.productId} name={product.name} inStock={product.inStock} quantity={quantity} appearance="large" />
        <AddToCartButton productId={product.productId} name={product.name} inStock={product.inStock} quantity={quantity} appearance="large" buyNow />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {whatsapp && (
          <a href={`https://wa.me/${whatsapp}?text=${whatsappText}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#25d366] px-4 text-sm font-semibold text-white transition hover:bg-[#1ebe5b]">
            <WhatsAppIcon /> Order on WhatsApp
          </a>
        )}
        {hotline && (
          <a href={`tel:${hotline}`} className="btn-outline h-12">
            <PhoneIcon size={18} /> Call for order
          </a>
        )}
      </div>

      <dl className="grid grid-cols-[110px_1fr] gap-y-2 border-t border-zinc-200 pt-4 text-sm">
        {product.brand && (
          <>
            <dt className="text-zinc-500">Brand</dt>
            <dd>
              <Link href={`/products?brand=${product.brand.slug}`} className="font-medium text-brand-700 hover:underline">
                {product.brand.name}
              </Link>
            </dd>
          </>
        )}
        {product.category && (
          <>
            <dt className="text-zinc-500">Category</dt>
            <dd>
              <Link href={`/products?category=${product.category.slug}`} className="font-medium text-brand-700 hover:underline">
                {product.category.name}
              </Link>
            </dd>
          </>
        )}
        <dt className="text-zinc-500">SKU</dt>
        <dd className="text-zinc-800">{product.sku}</dd>
        {product.countryOfOrigin && (
          <>
            <dt className="text-zinc-500">Origin</dt>
            <dd className="text-zinc-800">{product.countryOfOrigin}</dd>
          </>
        )}
      </dl>

      <button type="button" onClick={toggleWishlist} className="inline-flex w-fit items-center gap-2 text-sm font-medium text-zinc-600 hover:text-rose-600">
        <HeartIcon size={18} className={saved ? "fill-rose-500 text-rose-500" : ""} /> {saved ? "Saved to wishlist" : "Add to wishlist"}
      </button>
    </div>
  );
}
