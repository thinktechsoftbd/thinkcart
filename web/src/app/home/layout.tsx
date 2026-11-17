import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountNav, AccountNavList } from "@/components/account/AccountNav";

export const metadata: Metadata = { title: { default: "My account", template: "%s | My account | ThinkCart" } };

export default function AccountLayout({ children }: LayoutProps<"/home">) {
  return (
    <div className="container-tc grid items-start gap-6 py-6 lg:grid-cols-[250px_1fr]">
      <aside className="lg:sticky lg:top-44">
        <Suspense fallback={<AccountNavList pathname={null} />}>
          <AccountNav />
        </Suspense>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
