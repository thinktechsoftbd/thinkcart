"use client";

import Link from "next/link";
import { useState } from "react";
import { toggleWishlistAction } from "@/lib/actions";
import { money, withVariant } from "@/lib/format";
import type { ProductDetail } from "@/lib/types";
import { useCart } from "@/components/cart/CartProvider";
import { HeartIcon, PhoneIcon, StarIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { AddToCartButton } from "./AddToCartButton";

export function PurchasePanel({ product, whatsapp, hotline }: { product: ProductDetail; whatsapp: string | null; hotline: string | null }) {
  const initial = product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const [variantId, setVariantId] = useState(initial.variantId);
  const [quantity, setQuantity] = useState(initial.minOrderQty);
  const [saved, setSaved] = useState(false);
  const { notify } = useCart();
  const variant = product.variants.find((v) => v.variantId === variantId) ?? initial;
  const max = Math.max(1, Math.min(variant.maxOrderQty ?? 99, variant.availableQuantity || 99));

  const whatsappText = encodeURIComponent(`Hello ThinkCart, I'd like to order: ${product.name} (${variant.title}) × ${quantity}`);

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
          {product.variants.length === 1 ? withVariant(product.name, variant.title) : product.name}
        </h1>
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
        <span className="text-3xl font-bold text-brand-800">{money(variant.price)}</span>
        {variant.compareAtPrice && <span className="text-lg text-zinc-400 line-through">{money(variant.compareAtPrice)}</span>}
        {variant.discountPercent && (
          <span className="rounded-md bg-rose-50 px-2 py-0.5 text-sm font-semibold text-rose-700">Save {variant.discountPercent}%</span>
        )}
      </div>

      {product.shortDescription && <p className="leading-7 text-zinc-600">{product.shortDescription}</p>}

      {product.variants.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-zinc-800">Size</legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <button
                key={v.variantId}
                type="button"
                onClick={() => {
                  setVariantId(v.variantId);
                  setQuantity(v.minOrderQty);
                }}
                aria-pressed={v.variantId === variantId}
                className={`rounded-lg border-2 px-4 py-2 text-sm font-semibold transition ${
                  v.variantId === variantId ? "border-brand-600 bg-brand-50 text-brand-800" : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                } ${v.inStock ? "" : "opacity-50 line-through"}`}
              >
                {v.title}
                <span className="ml-2 font-normal text-zinc-500">{money(v.price)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <span className="text-sm font-semibold text-zinc-800">Quantity</span>
        <QuantityStepper value={quantity} onChange={setQuantity} min={variant.minOrderQty} max={max} />
        <span className={`text-sm font-medium ${variant.inStock ? "text-brand-700" : "text-rose-600"}`}>
          {variant.inStock ? "In stock" : "Out of stock"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <AddToCartButton variantId={variant.variantId} name={product.name} inStock={variant.inStock} quantity={quantity} variant="large" />
        <AddToCartButton variantId={variant.variantId} name={product.name} inStock={variant.inStock} quantity={quantity} variant="large" buyNow />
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
        <dd className="text-zinc-800">{variant.sku}</dd>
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
