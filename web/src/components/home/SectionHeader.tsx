import Link from "next/link";
import { ChevronRightIcon } from "@/components/ui/Icons";

export function SectionHeader({ title, href, linkLabel = "View all" }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="relative pb-2 text-xl font-bold text-zinc-900 sm:text-2xl">
        {title}
        <span className="absolute bottom-0 left-0 h-1 w-12 rounded-full bg-accent-500" />
      </h2>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
          {linkLabel} <ChevronRightIcon size={16} />
        </Link>
      )}
    </div>
  );
}
