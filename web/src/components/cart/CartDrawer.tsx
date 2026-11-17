"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getRecommendationsAction } from "@/lib/actions";
import { money, withVariant } from "@/lib/format";
import type { ProductCard } from "@/lib/types";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { ProductImage } from "@/components/product/ProductImage";
import { ArrowRight } from "./ArrowRight";
import { CartIcon, ChevronLeftIcon, ChevronRightIcon, XIcon } from "@/components/ui/Icons";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { useCart } from "./CartProvider";

export function CartDrawer() {
  const { cart, open, setOpen, setQuantity, remove, pending } = useCart();
  const [suggestions, setSuggestions] = useState<ProductCard[]>([]);
  const rail = useRef<HTMLDivElement>(null);
  const itemKey = cart?.items.map((i) => i.variantId).join(",") ?? "";

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void getRecommendationsAction().then((list) => !cancelled && setSuggestions(list));
    return () => {
      cancelled = true;
    };
  }, [open, itemKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  const scroll = (dir: number) => rail.current?.scrollBy({ left: dir * 260, behavior: "smooth" });
  const items = cart?.items ?? [];

  return (
    <div className={`fixed inset-0 z-[60] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-zinc-900/40 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
      <aside
        role="dialog"
        aria-label="Shopping cart"
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <header className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <h2 className="text-base font-bold tracking-wide text-zinc-900 uppercase">Shopping cart</h2>
          <button type="button" onClick={() => setOpen(false)} className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-900">
            Close <ArrowRight />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-zinc-500">
              <CartIcon size={44} className="text-zinc-300" />
              <p className="font-medium text-zinc-700">Your cart is empty</p>
              <button type="button" className="btn-primary" onClick={() => setOpen(false)}>
                Continue shopping
              </button>
            </div>
          ) : (
            <ul className={`space-y-3 ${pending ? "opacity-70" : ""}`}>
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-3 rounded-xl border border-zinc-200 p-3 shadow-sm">
                  <Link href={`/products/${item.slug}`} onClick={() => setOpen(false)} className="h-20 w-20 shrink-0 rounded-lg border border-zinc-100 bg-zinc-50 p-1.5">
                    <ProductImage src={item.imageUrl} alt={item.name} className="h-full w-full" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/products/${item.slug}`} onClick={() => setOpen(false)} className="line-clamp-2 text-sm font-medium text-zinc-800 hover:text-brand-700">
                        {withVariant(item.name, item.variantTitle)}
                      </Link>
                      <button type="button" onClick={() => remove(item.variantId)} className="text-zinc-400 hover:text-rose-600" aria-label={`Remove ${item.name}`}>
                        <XIcon size={18} />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                      <QuantityStepper
                        size="sm"
                        value={item.quantity}
                        max={item.maxOrderQty ?? 99}
                        onChange={(qty) => setQuantity(item.variantId, qty)}
                        disabled={pending}
                      />
                      <span className="text-zinc-500">× {money(item.unitPrice)}</span>
                      <span className="ml-auto font-semibold text-zinc-900">{money(item.lineTotal)}</span>
                    </div>
                    {!item.inStock && <p className="mt-1 text-xs font-medium text-rose-600">Out of stock — remove to continue</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {suggestions.length > 0 && (
          <section className="border-t border-zinc-200 bg-zinc-50 px-5 py-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="border-b-2 border-accent-500 pb-1 text-base font-bold text-zinc-900">You may also like</h3>
              <div className="flex gap-2">
                <button type="button" onClick={() => scroll(-1)} className="grid h-8 w-8 place-items-center rounded-full bg-accent-100 text-accent-700 hover:bg-accent-200" aria-label="Previous">
                  <ChevronLeftIcon size={16} />
                </button>
                <button type="button" onClick={() => scroll(1)} className="grid h-8 w-8 place-items-center rounded-full bg-accent-500 text-white hover:bg-accent-600" aria-label="Next">
                  <ChevronRightIcon size={16} />
                </button>
              </div>
            </div>
            <div ref={rail} className="scrollbar-none flex snap-x gap-3 overflow-x-auto">
              {suggestions.map((p) => (
                <div key={p.productId} className="flex w-60 shrink-0 snap-start items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3">
                  <ProductImage src={p.imageUrl} alt={p.name} className="h-14 w-14 shrink-0" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-800">{p.name}</p>
                    <p className="text-xs text-zinc-500">{money(p.price)}</p>
                    <div className="mt-1.5">
                      <AddToCartButton variantId={p.defaultVariantId} name={p.name} inStock={p.inStock} variant="compact" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="border-t border-zinc-200 px-5 py-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-semibold text-zinc-700">Total:</span>
            <span className="text-xl font-bold text-zinc-900">{money(cart?.subtotal ?? 0)}</span>
          </div>
          {items.length > 0 ? (
            <Link href="/checkout" onClick={() => setOpen(false)} className="btn-accent h-12 w-full text-base uppercase">
              Checkout
            </Link>
          ) : (
            <button type="button" disabled className="btn-accent h-12 w-full text-base uppercase">
              Checkout
            </button>
          )}
        </footer>
      </aside>
    </div>
  );
}
