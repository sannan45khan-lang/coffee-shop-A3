"use client";

import ErrorView from "@/components/ErrorView";

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView reset={reset} title="We couldn't load this page" />;
}
