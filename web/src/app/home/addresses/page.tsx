import type { Metadata } from "next";
import { Suspense } from "react";
import { withCustomer } from "@/lib/account";
import { store } from "@/lib/store";
import { AddressBook } from "@/components/account/AddressBook";

export const metadata: Metadata = { title: "Addresses" };

export default function AddressesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100" />}>
      <Addresses />
    </Suspense>
  );
}

async function Addresses() {
  const [addresses, districts] = await Promise.all([
    withCustomer("/home/addresses", (token) => store.addresses(token)),
    store.districts(),
  ]);
  return <AddressBook addresses={addresses} districts={districts} />;
}
