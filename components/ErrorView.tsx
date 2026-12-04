"use client";

// Friendly error screen used by every error.tsx file. No stack trace is shown;
// Next.js only gives the browser a short "digest" id that matches the server log.
export default function ErrorView({ reset, title = "Something went wrong" }: { reset: () => void; title?: string }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-6xl">😕</p>
      <h1 className="mt-4 text-3xl font-bold text-amber-950">{title}</h1>
      <p className="mt-3 text-stone-600">Please try again. If the problem continues, come back in a few minutes.</p>
      <button onClick={reset} className="mt-6 rounded-lg bg-amber-800 px-5 py-2.5 font-semibold text-white hover:bg-amber-900">
        Try again
      </button>
    </div>
  );
}
