import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const orderShimmer = "skeleton-shimmer rounded bg-surface-secondary";

export function OrderDetailLoading() {
  return (
    <div
      className="font-sans max-w-7xl mx-auto space-y-6 pb-10"
      role="status"
      aria-label="Loading order"
    >
      <DashboardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className={`${orderShimmer} h-9 w-9`} />
          <div aria-hidden="true" className="space-y-2">
            <div className="flex items-center gap-2">
              <div className={`${orderShimmer} h-6 w-40`} />
              <div className={`${orderShimmer} h-5 w-24 rounded-full`} />
            </div>
            <div className={`${orderShimmer} h-4 w-56 max-w-full`} />
          </div>
        </div>
        <div aria-hidden="true" className="flex gap-2">
          <div className={`${orderShimmer} h-8 w-20`} />
          <div className={`${orderShimmer} h-8 w-16`} />
          <div className={`${orderShimmer} h-8 w-20`} />
        </div>
      </DashboardHeader>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="order-2 space-y-4 lg:order-1 lg:col-span-7">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div aria-hidden="true" className="flex items-center gap-2">
                <div className={`${orderShimmer} h-4 w-4`} />
                <div className={`${orderShimmer} h-5 w-24`} />
              </div>
              <div aria-hidden="true" className={`${orderShimmer} h-8 w-28`} />
            </CardHeader>
            <CardContent className="space-y-4 pt-0" aria-hidden="true">
              {[0, 1].map((row) => (
                <div key={row} className="space-y-3 rounded-lg border bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className={`${orderShimmer} h-5 w-44 max-w-full`} />
                      <div className={`${orderShimmer} h-4 w-28`} />
                    </div>
                    <div className={`${orderShimmer} h-6 w-28 rounded-full`} />
                  </div>
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <div className={`${orderShimmer} h-8 w-20`} />
                    <div className={`${orderShimmer} h-8 w-24`} />
                    <div className={`${orderShimmer} h-8 w-20`} />
                  </div>
                  <div className="space-y-2 border-t pt-3">
                    <div className="space-y-2 rounded-lg border bg-surface-secondary/40 px-3 py-2">
                      <div className="flex justify-between gap-4">
                        <div className={`${orderShimmer} h-4 w-24`} />
                        <div className={`${orderShimmer} h-4 w-16`} />
                      </div>
                      <div className="flex justify-between gap-4">
                        <div className={`${orderShimmer} h-4 w-20`} />
                        <div className={`${orderShimmer} h-4 w-14`} />
                      </div>
                      <div className="flex justify-between gap-4 border-t pt-2">
                        <div className={`${orderShimmer} h-4 w-24`} />
                        <div className={`${orderShimmer} h-4 w-16`} />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <div className={`${orderShimmer} h-7 w-20 rounded-full`} />
                    <div className={`${orderShimmer} h-7 w-24 rounded-full`} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div
          className="order-1 space-y-4 lg:sticky lg:top-20 lg:order-2 lg:col-span-5"
          aria-hidden="true"
        >
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <div className={`${orderShimmer} h-4 w-4`} />
                <div className={`${orderShimmer} h-5 w-20`} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="flex items-center justify-between gap-4 border-b pb-3 last:border-0"
                >
                  <div className={`${orderShimmer} h-4 w-24`} />
                  <div className={`${orderShimmer} h-4 w-28`} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div className="flex items-center gap-2">
                <div className={`${orderShimmer} h-4 w-4`} />
                <div className={`${orderShimmer} h-5 w-32`} />
              </div>
              <div className={`${orderShimmer} h-8 w-24`} />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-surface-secondary/50 p-3">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="space-y-2 text-center">
                    <div className={`${orderShimmer} mx-auto h-3 w-12`} />
                    <div className={`${orderShimmer} mx-auto h-5 w-16 max-w-full`} />
                  </div>
                ))}
              </div>
              <div className="space-y-3 pt-2">
                {[0, 1].map((row) => (
                  <div
                    key={row}
                    className="flex items-center justify-between gap-4 border-b pb-3"
                  >
                    <div className="space-y-2">
                      <div className={`${orderShimmer} h-4 w-24`} />
                      <div className={`${orderShimmer} h-3 w-32`} />
                    </div>
                    <div className={`${orderShimmer} h-5 w-20`} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <span className="sr-only">Loading order…</span>
    </div>
  );
}
