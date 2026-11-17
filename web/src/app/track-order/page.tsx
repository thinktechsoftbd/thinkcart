import type { Metadata } from "next";
import { TrackOrderForm } from "@/components/account/TrackOrderForm";

export const metadata: Metadata = { title: "Track your order" };

export default function TrackOrderPage() {
  return (
    <div className="container-tc max-w-5xl py-8">
      <h1 className="text-2xl font-bold text-zinc-900">Track your order</h1>
      <p className="mt-1 text-zinc-600">Enter the order number from your SMS and the mobile number you ordered with.</p>
      <TrackOrderForm />
    </div>
  );
}
