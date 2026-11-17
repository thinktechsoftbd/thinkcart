import Link from "next/link";

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" className="fill-brand-700" />
      <path d="M9 12h3.2l3 13.2a2 2 0 0 0 2 1.6h9.3a2 2 0 0 0 1.9-1.4L31 16H14" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="18" cy="31" r="1.9" fill="white" />
      <circle cx="26.5" cy="31" r="1.9" fill="white" />
      <path d="M22.5 8.5c3.2-.4 5.4 1 6.3 3.6-3.1.6-5.4-.5-6.3-3.6Z" className="fill-accent-400" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2.5 ${className}`} aria-label="ThinkCart home">
      <LogoMark />
      <span className="text-xl font-extrabold tracking-tight text-brand-800">
        Think<span className="text-accent-500">Cart</span>
      </span>
    </Link>
  );
}
