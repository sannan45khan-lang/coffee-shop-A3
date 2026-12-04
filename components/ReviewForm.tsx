"use client";

import { useActionState } from "react";
import { reviewAction } from "@/app/actions/drinks";
import type { ActionState } from "@/data/types";
import FormMessage from "./FormMessage";
import SubmitButton from "./SubmitButton";

interface ReviewFormProps {
  drinkId: string;
  existing?: { rating: number; comment: string };
}

// Client Component: posts to the reviewAction Server Action and shows its result.
export default function ReviewForm({ drinkId, existing }: ReviewFormProps) {
  const [state, formAction] = useActionState<ActionState, FormData>(reviewAction, {});
  const rating = state.values?.rating ?? existing?.rating?.toString() ?? "";

  return (
    <form action={formAction} noValidate className="flex flex-col gap-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-amber-100">
      <h3 className="font-bold text-amber-950">{existing ? "Update your review" : "Write a review"}</h3>
      <FormMessage message={state.message} ok={state.ok} />
      <input type="hidden" name="drinkId" value={drinkId} />

      <div className="flex flex-col gap-1">
        <label htmlFor="rating" className="text-sm font-medium text-stone-700">
          Rating
        </label>
        <select id="rating" name="rating" key={rating} defaultValue={rating} className="rounded-lg border border-amber-200 bg-white px-3 py-2">
          <option value="">-- Choose --</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {"⭐".repeat(n)} ({n})
            </option>
          ))}
        </select>
        {state.errors?.rating && <p className="text-sm text-red-600">{state.errors.rating}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="comment" className="text-sm font-medium text-stone-700">
          Comment
        </label>
        <textarea
          id="comment"
          name="comment"
          rows={3}
          defaultValue={state.values?.comment ?? existing?.comment}
          className="rounded-lg border border-amber-200 bg-white px-3 py-2"
        />
        {state.errors?.comment && <p className="text-sm text-red-600">{state.errors.comment}</p>}
      </div>

      <SubmitButton pendingText="Saving...">Save review</SubmitButton>
    </form>
  );
}
