"use client";

// Client Component: it reads the cart from Context and posts the form to the
// placeOrderAction Server Action, which validates everything again and saves
// the order in the database. useActionState gives us the errors / result.

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { placeOrderAction } from "@/app/actions/orders";
import type { ActionState } from "@/data/types";
import Field from "./Field";
import FormMessage from "./FormMessage";
import SubmitButton from "./SubmitButton";

const pickupTimes = ["ASAP (15 min)", "In 30 minutes", "In 1 hour", "In 2 hours"];
const paymentMethods = ["Cash on Pickup", "Card", "JazzCash"];

interface CheckoutFormProps {
  defaultName: string;
}

export default function CheckoutForm({ defaultName }: CheckoutFormProps) {
  const { items, totalPrice, clearCart } = useCart();
  const [state, formAction] = useActionState<ActionState, FormData>(placeOrderAction, {});

  // Empty the cart once the server has saved the order.
  useEffect(() => {
    if (state.ok) clearCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok, state.orderId]);

  // Confirmation screen after a successful order.
  if (state.ok && state.orderId) {
    return (
      <div className="mx-auto max-w-lg rounded-xl bg-white p-8 text-center shadow-sm ring-1 ring-green-200">
        <p className="text-5xl">✅</p>
        <h2 className="mt-3 text-2xl font-bold text-green-700">Order placed!</h2>
        <p className="mt-2 text-stone-600">
          Your order number is <span className="font-bold">#{state.orderNumber}</span>. We will start brewing right away.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/dashboard/orders/${state.orderId}`}
            className="rounded-lg bg-amber-800 px-5 py-2.5 font-semibold text-white hover:bg-amber-900"
          >
            Track my order
          </Link>
          <Link href="/menu" className="rounded-lg border border-amber-800 px-5 py-2.5 font-semibold text-amber-800 hover:bg-amber-100">
            Order more drinks
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl bg-white p-10 text-center shadow-sm">
        <p className="mb-4 text-lg text-stone-600">Your order is empty. Add a drink before checking out.</p>
        <Link href="/menu" className="rounded-lg bg-amber-800 px-5 py-2.5 font-semibold text-white hover:bg-amber-900">
          Browse the Menu
        </Link>
      </div>
    );
  }

  const grandTotal = totalPrice + Math.round(totalPrice * 0.05);
  // Only ids and choices are sent; the server works out the prices itself.
  const cartJson = JSON.stringify(
    items.map(({ drinkId, size, milk, extras, quantity }) => ({ drinkId, size, milk, extras, quantity }))
  );

  return (
    <form
      action={formAction}
      noValidate
      className="mx-auto flex max-w-xl flex-col gap-4 rounded-xl bg-white p-6 shadow-sm ring-1 ring-amber-100"
    >
      <FormMessage message={state.message} />
      <input type="hidden" name="items" value={cartJson} />

      <Field label="Full Name" name="customerName" defaultValue={state.values?.customerName ?? defaultName} error={state.errors?.customerName} placeholder="Ali Khan" />
      <Field label="Phone Number" name="phone" defaultValue={state.values?.phone} error={state.errors?.phone} placeholder="03001234567" />

      <div className="flex flex-col gap-1">
        <label htmlFor="pickupTime" className="font-medium text-stone-700">
          Pickup Time
        </label>
        <select
          id="pickupTime"
          name="pickupTime"
          key={state.values?.pickupTime}
          defaultValue={state.values?.pickupTime ?? ""}
          className={`rounded-lg border bg-white px-4 py-2.5 ${state.errors?.pickupTime ? "border-red-500" : "border-amber-200"}`}
        >
          <option value="">-- Select a time --</option>
          {pickupTimes.map((time) => (
            <option key={time} value={time}>
              {time}
            </option>
          ))}
        </select>
        {state.errors?.pickupTime && <p className="text-sm text-red-600">{state.errors.pickupTime}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <span className="font-medium text-stone-700">Payment Method</span>
        <div className="flex flex-wrap gap-4">
          {paymentMethods.map((method) => (
            <label key={method} className="flex cursor-pointer items-center gap-2 text-stone-700">
              <input
                type="radio"
                name="paymentMethod"
                value={method}
                defaultChecked={state.values?.paymentMethod === method}
                className="accent-amber-800"
              />
              {method}
            </label>
          ))}
        </div>
        {state.errors?.paymentMethod && <p className="text-sm text-red-600">{state.errors.paymentMethod}</p>}
      </div>

      <div className="flex justify-between border-t border-amber-100 pt-4 text-lg font-bold text-amber-900">
        <span>Total to pay (incl. 5% tax)</span>
        <span>Rs {grandTotal}</span>
      </div>

      <SubmitButton fullWidth pendingText="Placing order...">
        Place Order
      </SubmitButton>
    </form>
  );
}
