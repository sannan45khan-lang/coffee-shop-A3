// An uncontrolled form field (label + input + error) for forms that post to a Server Action.
// The values are read from FormData on the server, so no useState is needed.

interface FieldProps {
  label: string;
  name: string;
  type?: string;
  error?: string;
  defaultValue?: string | number;
  placeholder?: string;
  autoComplete?: string;
}

export default function Field({ label, name, type = "text", error, defaultValue, placeholder, autoComplete }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="font-medium text-stone-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        className={`rounded-lg border bg-white px-4 py-2.5 outline-none focus:ring-2 ${
          error ? "border-red-500 focus:ring-red-200" : "border-amber-200 focus:border-amber-600 focus:ring-amber-200"
        }`}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
