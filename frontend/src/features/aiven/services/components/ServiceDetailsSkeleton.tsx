export default function ServiceDetailsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading service details"
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden"
    >
      {/* HEADER SKELETON */}

      <div className="shrink-0 space-y-3 pb-3">
        <div className="bg-muted h-3 w-36 animate-pulse rounded" />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-muted size-10 animate-pulse rounded-md" />

            <div className="space-y-2">
              <div className="bg-muted h-5 w-44 animate-pulse rounded" />

              <div className="flex items-center gap-2">
                <div className="bg-muted h-5 w-20 animate-pulse rounded" />

                <div className="bg-muted h-5 w-16 animate-pulse rounded" />

                <div className="bg-muted h-4 w-24 animate-pulse rounded" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-muted h-8 w-16 animate-pulse rounded-md" />

            <div className="bg-muted size-8 animate-pulse rounded-md" />

            <div className="bg-muted size-8 animate-pulse rounded-md" />
          </div>
        </div>
      </div>

      {/* TABS SKELETON */}

      <div className="flex shrink-0 items-center gap-5 border-b py-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="bg-muted h-4 w-24 animate-pulse rounded"
          />
        ))}
      </div>

      {/* CONTENT SKELETON */}

      <div className="min-h-0 flex-1 overflow-y-auto py-4">
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[2fr_1fr]">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="bg-card space-y-4 rounded-lg border p-4"
            >
              <div className="bg-muted h-5 w-32 animate-pulse rounded" />

              {Array.from({ length: 7 }).map((_, row) => (
                <div
                  key={row}
                  className="flex items-center justify-between gap-4"
                >
                  <div className="bg-muted h-3 w-24 animate-pulse rounded" />

                  <div className="bg-muted h-3 w-32 animate-pulse rounded" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
