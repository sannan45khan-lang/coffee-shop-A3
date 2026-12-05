"use client";

import ErrorView from "@/components/ErrorView";

// Catches errors in any page that has no closer error.tsx.
export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView reset={reset} />;
}
