"use client";

import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";
import { ProductImage } from "./ProductImage";

export function Gallery({ images, name }: { images: { url: string; altText: string | null }[]; name: string }) {
  const [active, setActive] = useState(0);
  const list = images.length ? images : [{ url: "", altText: name }];
  const go = (dir: number) => setActive((i) => (i + dir + list.length) % list.length);

  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {list.length > 1 && (
        <div className="scrollbar-none flex gap-2 overflow-x-auto sm:max-h-[520px] sm:w-20 sm:flex-col sm:overflow-y-auto">
          {list.map((image, i) => (
            <button
              key={`${image.url}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              className={`h-20 w-20 shrink-0 rounded-xl border-2 bg-white p-1.5 transition ${i === active ? "border-brand-600" : "border-zinc-200 hover:border-zinc-300"}`}
              aria-label={`Show image ${i + 1}`}
            >
              <ProductImage src={image.url || null} alt={image.altText ?? name} className="h-full w-full" />
            </button>
          ))}
        </div>
      )}
      <div className="group relative aspect-square flex-1 self-start overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <ProductImage src={list[active].url || null} alt={list[active].altText ?? name} className="h-full w-full p-6" />
        {list.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className="absolute top-1/2 left-3 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow opacity-0 transition group-hover:opacity-100" aria-label="Previous image">
              <ChevronLeftIcon size={18} />
            </button>
            <button type="button" onClick={() => go(1)} className="absolute top-1/2 right-3 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow opacity-0 transition group-hover:opacity-100" aria-label="Next image">
              <ChevronRightIcon size={18} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
