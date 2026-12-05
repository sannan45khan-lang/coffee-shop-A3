// Shown while the server loads this page's data from the database.
export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <p className="mb-6 text-center text-lg font-medium text-amber-800">☕ Loading...</p>
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-28 animate-pulse rounded-xl bg-amber-100" />
        ))}
      </div>
    </div>
  );
}
