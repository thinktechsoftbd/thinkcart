import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { getCategories, getSite } from "@/lib/catalog";
import { COOKIE } from "@/lib/config";
import { CartButton } from "@/components/cart/CartButtons";
import { HeartIcon, PhoneIcon, SearchIcon, TruckIcon, UserIcon } from "@/components/ui/Icons";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";

export async function Header() {
  const [site, categories] = await Promise.all([getSite(), getCategories()]);
  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      <div className="hidden bg-brand-950 text-xs text-brand-100 sm:block">
        <div className="container-tc flex h-8 items-center justify-between">
          <p>Pure, natural &amp; safe food — delivered across Bangladesh</p>
          <div className="flex items-center gap-4">
            {site.hotline && (
              <a href={`tel:${site.hotline}`} className="flex items-center gap-1.5 hover:text-white">
                <PhoneIcon size={13} /> {site.hotline}
              </a>
            )}
            <Link href="/track-order" className="hover:text-white">
              Track order
            </Link>
          </div>
        </div>
      </div>

      <div className="container-tc flex h-16 items-center gap-3 sm:h-20 sm:gap-6">
        <MobileMenu categories={categories} />
        <Logo />
        <Form action="/products" className="relative hidden flex-1 md:block">
          <input name="search" type="search" placeholder="Search for honey, ghee, dates…" className="input h-11 rounded-full bg-zinc-100 pr-12 pl-5" aria-label="Search products" />
          <button type="submit" className="absolute top-1/2 right-1.5 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-brand-700 text-white" aria-label="Search">
            <SearchIcon size={16} />
          </button>
        </Form>
        <nav className="ml-auto flex items-center gap-4 sm:gap-6">
          <Link href="/track-order" className="hidden flex-col items-center gap-0.5 text-xs text-zinc-700 hover:text-brand-700 lg:flex">
            <TruckIcon size={24} />
            Track order
          </Link>
          <Suspense fallback={<AccountLinkView signedIn={false} />}>
            <AccountLink />
          </Suspense>
          <Link href="/home/wishlist" className="hidden flex-col items-center gap-0.5 text-xs text-zinc-700 hover:text-brand-700 sm:flex">
            <HeartIcon size={24} />
            Wishlist
          </Link>
          <CartButton />
        </nav>
      </div>

      <Form action="/products" className="container-tc relative pb-3 md:hidden">
        <input name="search" type="search" placeholder="Search products…" className="input h-10 rounded-full bg-zinc-100 pr-11 pl-4" aria-label="Search products" />
        <button type="submit" className="absolute top-1/2 right-6 -translate-y-[calc(50%+6px)] text-zinc-500" aria-label="Search">
          <SearchIcon size={18} />
        </button>
      </Form>

      <nav className="hidden bg-brand-800 md:block" aria-label="Categories">
        <ul className="container-tc scrollbar-none flex h-11 items-center gap-1 overflow-x-auto text-sm font-medium text-white">
          <li>
            <Link href="/products?tag=offer" className="block rounded-md bg-accent-500 px-3 py-1.5 whitespace-nowrap hover:bg-accent-600">
              Offer zone
            </Link>
          </li>
          {categories.map((category) => (
            <li key={category.categoryId}>
              <Link href={`/products?category=${category.slug}`} className="block rounded-md px-3 py-1.5 whitespace-nowrap hover:bg-brand-700">
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

async function AccountLink() {
  const jar = await cookies();
  const signedIn = jar.has(COOKIE.accessToken) || jar.has(COOKIE.refreshToken);
  return <AccountLinkView signedIn={signedIn} />;
}

function AccountLinkView({ signedIn }: { signedIn: boolean }) {
  return (
    <Link href={signedIn ? "/home" : "/login"} className="flex flex-col items-center gap-0.5 text-xs text-zinc-700 hover:text-brand-700">
      <UserIcon size={24} />
      <span className="hidden sm:block">{signedIn ? "My account" : "Sign in"}</span>
    </Link>
  );
}
