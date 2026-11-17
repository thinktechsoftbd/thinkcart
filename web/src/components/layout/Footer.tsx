import Link from "next/link";
import { getCategories, getSite } from "@/lib/catalog";
import { FacebookIcon, InstagramIcon, LeafIcon, MailIcon, MapPinIcon, PhoneIcon, ReturnIcon, ShieldIcon, TruckIcon, YoutubeIcon } from "@/components/ui/Icons";
import { Logo } from "./Logo";

const promises = [
  { icon: LeafIcon, title: "100% natural", text: "Lab-tested, no additives" },
  { icon: TruckIcon, title: "Fast delivery", text: "Dhaka in 24–48 hours" },
  { icon: ShieldIcon, title: "Cash on delivery", text: "Pay when it arrives" },
  { icon: ReturnIcon, title: "Easy returns", text: "Problem? We'll fix it" },
];

export async function Footer() {
  const [site, categories] = await Promise.all([getSite(), getCategories()]);
  return (
    <footer className="mt-16 bg-brand-950 text-brand-100">
      <div className="border-b border-white/10">
        <div className="container-tc grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {promises.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-accent-400">
                <Icon size={22} />
              </span>
              <div>
                <p className="font-semibold text-white">{title}</p>
                <p className="text-sm text-brand-200/80">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="container-tc grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="inline-block rounded-xl bg-white px-3 py-2">
            <Logo />
          </div>
          <p className="mt-4 text-sm leading-6 text-brand-200/80">
            ThinkCart brings honest, natural groceries — honey, oils, ghee, dates, spices and more — from trusted producers to your door.
          </p>
          <div className="mt-4 flex gap-2">
            {site.social.facebook && (
              <a href={site.social.facebook} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Facebook">
                <FacebookIcon />
              </a>
            )}
            {site.social.instagram && (
              <a href={site.social.instagram} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Instagram">
                <InstagramIcon size={18} />
              </a>
            )}
            {site.social.youtube && (
              <a href={site.social.youtube} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="YouTube">
                <YoutubeIcon />
              </a>
            )}
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-white">Shop</h3>
          <ul className="space-y-2 text-sm">
            {categories.slice(0, 7).map((c) => (
              <li key={c.categoryId}>
                <Link href={`/products?category=${c.slug}`} className="hover:text-white">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-white">Help</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/track-order" className="hover:text-white">Track your order</Link></li>
            <li><Link href="/home" className="hover:text-white">My account</Link></li>
            <li><Link href="/home/orders" className="hover:text-white">Order history</Link></li>
            <li><Link href="/checkout" className="hover:text-white">Checkout</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-white">Contact</h3>
          <ul className="space-y-3 text-sm">
            {site.address && (
              <li className="flex gap-2"><MapPinIcon size={18} className="shrink-0 text-accent-400" /> {site.address}</li>
            )}
            {site.hotline && (
              <li className="flex gap-2"><PhoneIcon size={18} className="shrink-0 text-accent-400" /> <a href={`tel:${site.hotline}`} className="hover:text-white">{site.hotline}</a></li>
            )}
            {site.email && (
              <li className="flex gap-2"><MailIcon size={18} className="shrink-0 text-accent-400" /> <a href={`mailto:${site.email}`} className="hover:text-white">{site.email}</a></li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-brand-200/70">
        © {site.name} · All rights reserved
      </div>
    </footer>
  );
}
