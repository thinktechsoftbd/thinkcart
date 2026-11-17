"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/actions";
import { HeartIcon, HomeIcon, LockIcon, LogOutIcon, MapPinIcon, PackageIcon, UserIcon } from "@/components/ui/Icons";

const LINKS = [
  { href: "/home", label: "Dashboard", icon: HomeIcon },
  { href: "/home/orders", label: "My orders", icon: PackageIcon },
  { href: "/home/addresses", label: "Addresses", icon: MapPinIcon },
  { href: "/home/wishlist", label: "Wishlist", icon: HeartIcon },
  { href: "/home/profile", label: "Profile & password", icon: UserIcon },
];

/** Highlights the current page; reads the URL, so render it inside <Suspense>. */
export function AccountNav() {
  return <AccountNavList pathname={usePathname()} />;
}

/** Same menu without highlighting, used as the Suspense fallback. */
export function AccountNavList({ pathname }: { pathname: string | null }) {
  return (
    <nav className="card overflow-hidden p-2" aria-label="Account">
      <ul className="scrollbar-none flex gap-1 overflow-x-auto lg:flex-col">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = pathname !== null && (href === "/home" ? pathname === "/home" : pathname.startsWith(href));
          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition ${
                  active ? "bg-brand-700 text-white" : "text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <Icon size={18} /> {label}
              </Link>
            </li>
          );
        })}
        <li>
          <form action={logoutAction}>
            <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap text-rose-600 hover:bg-rose-50">
              <LogOutIcon size={18} /> Sign out
            </button>
          </form>
        </li>
      </ul>
      <p className="mt-2 hidden items-center gap-2 border-t border-zinc-100 px-3.5 pt-3 pb-1 text-xs text-zinc-400 lg:flex">
        <LockIcon size={14} /> Your session is secured
      </p>
    </nav>
  );
}
