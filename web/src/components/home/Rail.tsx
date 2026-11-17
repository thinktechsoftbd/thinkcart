"use client";

import { useRef, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";

/** Horizontally scrolling row with arrow buttons (featured categories, brands). */
export function Rail({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.8), behavior: "smooth" });
  return (
    <div className="relative">
      <div ref={ref} className="scrollbar-none flex snap-x gap-3 overflow-x-auto pb-1 sm:gap-4" aria-label={label}>
        {children}
      </div>
      <button type="button" onClick={() => scroll(-1)} className="absolute top-1/2 -left-3 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-accent-100 text-accent-700 shadow hover:bg-accent-200 sm:grid" aria-label="Scroll left">
        <ChevronLeftIcon size={18} />
      </button>
      <button type="button" onClick={() => scroll(1)} className="absolute top-1/2 -right-3 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-accent-500 text-white shadow hover:bg-accent-600 sm:grid" aria-label="Scroll right">
        <ChevronRightIcon size={18} />
      </button>
    </div>
  );
}
