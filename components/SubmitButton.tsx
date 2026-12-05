"use client";

import { useFormStatus } from "react-dom";

// Submit button that disables itself and shows "pendingText" while the
// Server Action of its <form> is running.
interface SubmitButtonProps {
  children: React.ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "danger";
  fullWidth?: boolean;
  small?: boolean;
  confirmMessage?: string;
}

export default function SubmitButton({
  children,
  pendingText = "Please wait...",
  variant = "primary",
  fullWidth = false,
  small = false,
  confirmMessage,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  const colors = {
    primary: "bg-amber-800 text-white hover:bg-amber-900",
    secondary: "border border-amber-800 text-amber-800 hover:bg-amber-100",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];

  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (confirmMessage && !window.confirm(confirmMessage)) e.preventDefault();
      }}
      className={`rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${colors} ${
        small ? "px-3 py-1.5 text-sm" : "px-5 py-2.5"
      } ${fullWidth ? "w-full" : ""}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}
