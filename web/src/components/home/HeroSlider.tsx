"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Banner } from "@/lib/types";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";

export function HeroSlider({ banners }: { banners: Banner[] }) {
  const [index, setIndex] = useState(0);
  const count = banners.length;

  useEffect(() => {
    if (count < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 5500);
    return () => clearInterval(timer);
  }, [count]);

  if (count === 0) return <div className="aspect-[16/7] rounded-2xl bg-gradient-to-br from-brand-100 to-brand-50" />;

  return (
    <div className="group relative overflow-hidden rounded-2xl bg-brand-50">
      <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(-${index * 100}%)` }}>
        {banners.map((banner, i) => {
          const image = (
            <picture>
              {banner.mobileImageUrl && <source media="(max-width: 640px)" srcSet={banner.mobileImageUrl} />}
              <img src={banner.imageUrl} alt={banner.title ?? "ThinkCart offer"} className="aspect-[16/7] w-full object-cover" loading={i === 0 ? "eager" : "lazy"} />
            </picture>
          );
          return (
            <div key={banner.bannerId} className="w-full shrink-0" aria-hidden={i !== index}>
              {banner.linkUrl ? <Link href={banner.linkUrl} tabIndex={i === index ? 0 : -1}>{image}</Link> : image}
            </div>
          );
        })}
      </div>
      {count > 1 && (
        <>
          <button type="button" onClick={() => setIndex((index - 1 + count) % count)} className="absolute top-1/2 left-3 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-zinc-800 opacity-0 shadow transition group-hover:opacity-100" aria-label="Previous banner">
            <ChevronLeftIcon size={18} />
          </button>
          <button type="button" onClick={() => setIndex((index + 1) % count)} className="absolute top-1/2 right-3 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-zinc-800 opacity-0 shadow transition group-hover:opacity-100" aria-label="Next banner">
            <ChevronRightIcon size={18} />
          </button>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {banners.map((b, i) => (
              <button key={b.bannerId} type="button" onClick={() => setIndex(i)} className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2 bg-white/60"}`} aria-label={`Show banner ${i + 1}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
