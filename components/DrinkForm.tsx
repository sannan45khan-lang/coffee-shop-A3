"use client";

import { useActionState } from "react";
import Link from "next/link";
import { saveDrinkAction } from "@/app/actions/drinks";
import type { ActionState, Drink } from "@/data/types";
import Field from "./Field";
import FormMessage from "./FormMessage";
import SubmitButton from "./SubmitButton";

const IMAGES = ["hot-coffee", "iced-coffee", "tea", "blended", "chocolate"];

interface DrinkFormProps {
  categories: { id: string; name: string }[];
  drink?: Drink & { categoryId: string }; // missing when adding a new drink
}

// Admin form for adding and editing a drink. Posts to saveDrinkAction.
export default function DrinkForm({ categories, drink }: DrinkFormProps) {
  const [state, formAction] = useActionState<ActionState, FormData>(saveDrinkAction, {});
  const v = state.values;
  const err = state.errors ?? {};
  // After an error, show what was typed; otherwise the saved drink (or empty).
  const val = (key: keyof Drink | "categoryId") => v?.[key] ?? (drink ? String(drink[key]) : "");
  const checked = (key: "popular" | "available", fallback: boolean) => (v ? v[key] === "on" : drink ? drink[key] : fallback);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4 rounded-xl bg-white p-6 shadow-sm ring-1 ring-amber-100">
      <FormMessage message={state.message} />
      <input type="hidden" name="drinkId" value={drink?.id ?? ""} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" name="name" defaultValue={val("name")} error={err.name} placeholder="Spanish Latte" />
        <Field label="Slug (used in the URL)" name="slug" defaultValue={val("slug")} error={err.slug} placeholder="spanish-latte" />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="font-medium text-stone-700">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={val("description")}
          className={`rounded-lg border bg-white px-4 py-2.5 ${err.description ? "border-red-500" : "border-amber-200"}`}
        />
        {err.description && <p className="text-sm text-red-600">{err.description}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price (Rs, Small)" name="price" type="number" defaultValue={val("price")} error={err.price} />
        <Field label="Calories" name="calories" type="number" defaultValue={val("calories")} error={err.calories} />
        <Field label="Caffeine (mg)" name="caffeineMg" type="number" defaultValue={val("caffeineMg")} error={err.caffeineMg} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="categoryId" className="font-medium text-stone-700">
            Category
          </label>
          <select id="categoryId" name="categoryId" key={val("categoryId")} defaultValue={val("categoryId")} className="rounded-lg border border-amber-200 bg-white px-4 py-2.5">
            <option value="">-- Choose --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {err.categoryId && <p className="text-sm text-red-600">{err.categoryId}</p>}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="image" className="font-medium text-stone-700">
            Image
          </label>
          <select id="image" name="image" key={val("image")} defaultValue={val("image")} className="rounded-lg border border-amber-200 bg-white px-4 py-2.5">
            <option value="">-- Choose --</option>
            {IMAGES.map((img) => (
              <option key={img} value={`/images/${img}.svg`}>
                {img}
              </option>
            ))}
          </select>
          {err.image && <p className="text-sm text-red-600">{err.image}</p>}
        </div>
      </div>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-stone-700">
          <input type="checkbox" name="popular" defaultChecked={checked("popular", false)} className="h-4 w-4 accent-amber-800" />
          Show as popular on the home page
        </label>
        <label className="flex items-center gap-2 text-stone-700">
          <input type="checkbox" name="available" defaultChecked={checked("available", true)} className="h-4 w-4 accent-amber-800" />
          Available on the menu
        </label>
      </div>

      <div className="flex gap-3">
        <SubmitButton pendingText="Saving...">{drink ? "Save changes" : "Add drink"}</SubmitButton>
        <Link href="/admin/drinks" className="rounded-lg border border-amber-800 px-5 py-2.5 font-semibold text-amber-800 hover:bg-amber-100">
          Cancel
        </Link>
      </div>
    </form>
  );
}
