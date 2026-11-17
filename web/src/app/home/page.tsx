import Link from "next/link";
import { Suspense } from "react";
import { withCustomer } from "@/lib/account";
import { money } from "@/lib/format";
import { store } from "@/lib/store";
import { OrdersTable } from "@/components/account/OrdersTable";
import { CheckIcon, HeartIcon, PackageIcon, TruckIcon } from "@/components/ui/Icons";

export default function AccountHomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { profile, stats, recentOrders } = await withCustomer("/home", (token) => store.dashboard(token));
  const cards = [
    { label: "Total orders", value: stats.totalOrders, icon: PackageIcon, tone: "bg-brand-50 text-brand-700" },
    { label: "In progress", value: stats.pendingOrders, icon: TruckIcon, tone: "bg-sky-50 text-sky-700" },
    { label: "Delivered", value: stats.deliveredOrders, icon: CheckIcon, tone: "bg-emerald-50 text-emerald-700" },
    { label: "Wishlist", value: stats.wishlistCount, icon: HeartIcon, tone: "bg-rose-50 text-rose-600" },
  ];

  return (
    <div className="space-y-6">
      <section className="card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-brand-800 to-brand-600 p-6 text-white">
        <div>
          <p className="text-sm text-brand-100">Welcome back,</p>
          <h1 className="text-2xl font-bold">{profile.fullName}</h1>
          <p className="mt-1 text-sm text-brand-100">{profile.mobile}{profile.email ? ` · ${profile.email}` : ""}</p>
        </div>
        <div className="rounded-xl bg-white/10 px-5 py-3 text-right">
          <p className="text-xs text-brand-100">Total spent</p>
          <p className="text-xl font-bold">{money(stats.totalSpent)}</p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card flex items-center gap-3 p-4">
            <span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}>
              <Icon size={22} />
            </span>
            <div>
              <p className="text-2xl font-bold text-zinc-900">{value}</p>
              <p className="text-xs text-zinc-500">{label}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <h2 className="font-semibold text-zinc-900">Recent orders</h2>
          <Link href="/home/orders" className="text-sm font-semibold text-brand-700 hover:underline">View all</Link>
        </div>
        <OrdersTable orders={recentOrders} />
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-28 rounded-2xl bg-zinc-200" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-20 rounded-2xl bg-zinc-100" />)}
      </div>
      <div className="h-64 rounded-2xl bg-zinc-100" />
    </div>
  );
}
