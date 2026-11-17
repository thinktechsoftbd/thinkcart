import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { withCustomer } from "@/lib/account";
import { store } from "@/lib/store";
import { ProductGrid } from "@/components/product/ProductCard";
import { HeartIcon } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h1 className="text-lg font-bold text-zinc-900">My wishlist</h1>
      </div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100" />}>
        <Wishlist />
      </Suspense>
    </div>
  );
}

async function Wishlist() {
  const products = await withCustomer("/home/wishlist", (token) => store.wishlist(token));
  if (products.length === 0) {
    return (
      <div className="card p-10 text-center text-sm text-zinc-500">
        <HeartIcon size={36} className="mx-auto text-zinc-300" />
        <p className="mt-3">Nothing saved yet. Tap “Add to wishlist” on any product.</p>
        <Link href="/products" className="btn-primary mt-5">Browse products</Link>
      </div>
    );
  }
  return <ProductGrid products={products} />;
}
