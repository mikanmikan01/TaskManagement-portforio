export function TaskBoardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-10 w-56 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-10 w-32 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <li
            key={index}
            className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-5 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-4 w-1/2 rounded bg-zinc-100 dark:bg-zinc-800/80" />
              <div className="h-4 w-2/3 rounded bg-zinc-100 dark:bg-zinc-800/80" />
              <div className="h-4 w-1/3 rounded bg-zinc-100 dark:bg-zinc-800/80" />
            </div>
            <div className="mt-3 h-4 w-full rounded bg-zinc-100 dark:bg-zinc-800/80" />
          </li>
        ))}
      </ul>
    </div>
  );
}
