"use client";

import Link from "next/link";
import { useState } from "react";
import type { Category } from "@/lib/types";
import { MenuIcon, XIcon } from "@/components/ui/Icons";
import { Logo } from "./Logo";

export function MobileMenu({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="text-zinc-700 md:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
        <MenuIcon size={26} />
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div className="absolute inset-0 bg-zinc-900/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-80 max-w-[85%] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-200 p-4">
              <Logo />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="text-zinc-500">
                <XIcon />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-2" onClick={() => setOpen(false)}>
              <Link href="/products?tag=offer" className="block rounded-lg px-3 py-2.5 font-semibold text-accent-600 hover:bg-zinc-50">
                Offer zone
              </Link>
              {categories.map((c) => (
                <Link key={c.categoryId} href={`/products?category=${c.slug}`} className="block rounded-lg px-3 py-2.5 text-zinc-800 hover:bg-zinc-50">
                  {c.name}
                  {c.nameLocal && <span className="ml-2 text-sm text-zinc-400">{c.nameLocal}</span>}
                </Link>
              ))}
              <hr className="my-2 border-zinc-100" />
              <Link href="/track-order" className="block rounded-lg px-3 py-2.5 text-zinc-800 hover:bg-zinc-50">
                Track order
              </Link>
              <Link href="/home" className="block rounded-lg px-3 py-2.5 text-zinc-800 hover:bg-zinc-50">
                My account
              </Link>
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
