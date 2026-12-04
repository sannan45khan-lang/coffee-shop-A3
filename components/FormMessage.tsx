// The message box shown at the top of a form after a Server Action runs.
interface FormMessageProps {
  message?: string;
  ok?: boolean;
}

export default function FormMessage({ message, ok }: FormMessageProps) {
  if (!message) return null;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-lg p-3 text-sm ${ok ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}
    >
      {message}
    </p>
  );
}
