/* eslint-disable @next/next/no-img-element -- images come from the ERP file store or local SVG art */
import { LeafIcon } from "@/components/ui/Icons";

export function ProductImage({
  src,
  alt,
  className = "",
  sizes = "contain",
}: {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: "contain" | "cover";
}) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-brand-50 to-zinc-100 text-brand-300 ${className}`}>
        <LeafIcon size={40} />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={`${sizes === "cover" ? "object-cover" : "object-contain"} ${className}`}
    />
  );
}
