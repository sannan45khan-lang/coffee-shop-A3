import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import CheckoutForm from "@/components/CheckoutForm";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Enter your details and choose a pickup time to place your coffee order.",
};

// Logged-in users only (checked by proxy.ts AND here on the server).
export default async function CheckoutPage() {
  const user = await requireUser("/checkout");

  return (
    <div>
      <PageHeader title="Checkout" subtitle="Tell us when you will pick up your order." />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <CheckoutForm defaultName={user.name} />
      </div>
    </div>
  );
}
