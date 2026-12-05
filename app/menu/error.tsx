"use client";

import ErrorView from "@/components/ErrorView";

// Shown if loading the menu fails (for example, the database is down).
export default function MenuError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView reset={reset} title="We couldn't load the menu" />;
}
