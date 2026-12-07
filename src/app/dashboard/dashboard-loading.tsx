import { DashboardHeader } from "@/app/dashboard/dashboard-header";

type DashboardLoadingVariant = "overview" | "list" | "form" | "detail";

interface DashboardLoadingProps {
  variant?: DashboardLoadingVariant;
}

const shimmer = "skeleton-shimmer rounded bg-surface-secondary";

export function DashboardLoading({ variant = "overview" }: DashboardLoadingProps) {
  const widthClass =
    variant === "form" ? "max-w-5xl" : variant === "overview" ? "" : "max-w-7xl";

  return (
    <div
      className={`mx-auto space-y-6 ${widthClass}`}
      role="status"
      aria-label="Loading dashboard page"
    >
      <DashboardHeader>
        <div aria-hidden="true" className="space-y-2">
          <div className={`${shimmer} h-7 w-48 sm:h-8`} />
          <div className={`${shimmer} h-3.5 w-64 max-w-full`} />
        </div>
      </DashboardHeader>

      {variant === "overview" && (
        <>
          <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="space-y-2 rounded-xl border bg-surface p-4">
                <div className={`${shimmer} h-4 w-24 max-w-full`} />
                <div className={`${shimmer} h-6 w-16`} />
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="grid gap-4 lg:grid-cols-2">
            {[0, 1].map((item) => (
              <div key={item} className="space-y-3 rounded-xl border bg-surface p-4">
                <div className={`${shimmer} h-5 w-36`} />
                {[0, 1, 2].map((row) => (
                  <div key={row} className={`${shimmer} h-12 w-full`} />
                ))}
              </div>
            ))}
          </div>
        </>
      )}

      {variant === "list" && (
        <>
          <div aria-hidden="true" className="flex flex-col gap-3 sm:flex-row">
            <div className={`${shimmer} h-9 w-full sm:max-w-sm`} />
            <div className={`${shimmer} h-9 w-full sm:max-w-40`} />
            <div className={`${shimmer} h-9 w-28 sm:ml-auto`} />
          </div>
          <div aria-hidden="true" className="space-y-3">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="rounded-xl border bg-surface p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className={`${shimmer} h-5 w-48 max-w-full`} />
                    <div className={`${shimmer} h-4 w-64 max-w-full`} />
                  </div>
                  <div className={`${shimmer} h-6 w-24 shrink-0 rounded-full`} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <div className={`${shimmer} h-4 w-28`} />
                  <div className={`${shimmer} h-4 w-24`} />
                  <div className={`${shimmer} h-4 w-20`} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {variant === "form" && (
        <div aria-hidden="true" className="grid gap-4 lg:grid-cols-2">
          {[0, 1].map((card) => (
            <div key={card} className="space-y-5 rounded-xl border bg-surface p-5">
              <div className={`${shimmer} h-5 w-40`} />
              {[0, 1, 2, 3].map((field) => (
                <div key={field} className="space-y-2">
                  <div className={`${shimmer} h-3.5 w-28`} />
                  <div className={`${shimmer} h-10 w-full`} />
                </div>
              ))}
            </div>
          ))}
          <div className="flex justify-end gap-2 lg:col-span-2">
            <div className={`${shimmer} h-9 w-20`} />
            <div className={`${shimmer} h-9 w-28`} />
          </div>
        </div>
      )}

      {variant === "detail" && (
        <div aria-hidden="true" className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {[0, 1].map((card) => (
              <div key={card} className="space-y-4 rounded-xl border bg-surface p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className={`${shimmer} h-5 w-40`} />
                  <div className={`${shimmer} h-8 w-24`} />
                </div>
                {[0, 1, 2].map((row) => (
                  <div key={row} className={`${shimmer} h-12 w-full`} />
                ))}
              </div>
            ))}
          </div>
          <div className="space-y-4 lg:col-span-5">
            {[0, 1].map((card) => (
              <div key={card} className="space-y-4 rounded-xl border bg-surface p-5">
                <div className={`${shimmer} h-5 w-36`} />
                {[0, 1, 2].map((row) => (
                  <div key={row} className={`${shimmer} h-8 w-full`} />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <span className="sr-only">Loading…</span>
    </div>
  );
}
