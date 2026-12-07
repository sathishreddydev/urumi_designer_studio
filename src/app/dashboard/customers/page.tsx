"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";
import { Suspense } from "react";
import {
  useState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Phone } from "lucide-react";
import Link from "next/link";
import { SearchInput } from "@/components/ui/searchInput";

const LIMIT = 20;

type CustomerListItem = {
  id: string;
  name: string;
  mobile: string | null;
  linkedCustomer?: { name: string; mobile: string | null } | null;
  orders?: { id: string }[];
};

type CustomerPage = {
  customers: CustomerListItem[];
  total: number;
  page: number;
  limit: number;
};

export default function CustomersPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="list" />}>
      <CustomersPageContent />
    </Suspense>
  );
}

function CustomersPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [columnCount, setColumnCount] = useState(1);
  const [scrollMargin, setScrollMargin] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const syncToUrl = useCallback((nextSearch: string) => {
    const params = new URLSearchParams();
    if (nextSearch) params.set("search", nextSearch);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [pathname, router]);

  useEffect(() => {
    const tablet = window.matchMedia("(min-width: 640px)");
    const desktop = window.matchMedia("(min-width: 1024px)");
    const updateColumnCount = () => {
      setColumnCount(desktop.matches ? 3 : tablet.matches ? 2 : 1);
    };

    updateColumnCount();
    tablet.addEventListener("change", updateColumnCount);
    desktop.addEventListener("change", updateColumnCount);

    return () => {
      tablet.removeEventListener("change", updateColumnCount);
      desktop.removeEventListener("change", updateColumnCount);
    };
  }, []);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteQuery({
    queryKey: ["customers", search],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      params.set("page", String(pageParam));
      params.set("limit", String(LIMIT));
      const res = await fetch(`/api/customers?${params}`);
      if (!res.ok) throw new Error("Failed to fetch customers.");
      return (await res.json()) as CustomerPage;
    },
    getNextPageParam: (lastPage) =>
      lastPage.page * lastPage.limit < lastPage.total
        ? lastPage.page + 1
        : undefined,
  });

  const customers = useMemo(
    () => data?.pages.flatMap((page) => page.customers) ?? [],
    [data]
  );

  useLayoutEffect(() => {
    const updateScrollMargin = () => {
      const listElement = listRef.current;
      const scrollElement = scrollRef.current?.closest("main");
      if (!listElement || !scrollElement) return;

      setScrollMargin(
        listElement.getBoundingClientRect().top +
          scrollElement.scrollTop -
          scrollElement.getBoundingClientRect().top
      );
    };

    updateScrollMargin();
    window.addEventListener("resize", updateScrollMargin);
    return () => window.removeEventListener("resize", updateScrollMargin);
  }, [customers.length]);

  const total = data?.pages[0]?.total ?? 0;
  const customerRows = useMemo(() => {
    const rows: CustomerListItem[][] = [];
    for (let index = 0; index < customers.length; index += columnCount) {
      rows.push(customers.slice(index, index + columnCount));
    }
    return rows;
  }, [customers, columnCount]);

  const rowVirtualizer = useVirtualizer({
    count: customerRows.length + (hasNextPage ? 1 : 0),
    getScrollElement: () => scrollRef.current?.closest("main") ?? null,
    estimateSize: () => 144,
    getItemKey: (index) => `${search}-${columnCount}-${index}`,
    scrollMargin,
    overscan: 4,
  });
  const virtualRows = rowVirtualizer.getVirtualItems();

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || isFetchNextPageError) return;
    const lastVirtualRow = virtualRows[virtualRows.length - 1];
    if (lastVirtualRow && lastVirtualRow.index >= customerRows.length) {
      void fetchNextPage();
    }
  }, [
    customerRows.length,
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
    virtualRows,
  ]);

  return (
    <div ref={scrollRef} className="space-y-4">
      <DashboardHeader className="flex items-center justify-between gap-5">
        <div className="shrink-0">
          <h1 className="text-xl font-bold leading-tight sm:text-2xl">
            Customers
          </h1>
          <p className="text-xs text-muted">
            {total} total
          </p>
        </div>

        <div className="flex flex-1 items-center justify-end gap-2">
          <SearchInput
            placeholder="Search customers..."
            value={search}
            onChange={(value) => {
              setSearch(value);
              const scrollContainer = scrollRef.current?.closest("main");
              if (scrollContainer) scrollContainer.scrollTop = 0;
              syncToUrl(value);
            }}
          />

          <Link href="/dashboard/customers/new" className="shrink-0">
            <Button className="h-9 w-9 p-0 sm:h-9 sm:w-auto sm:px-4">
              <Plus className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">Add Customer</span>
            </Button>
          </Link>
        </div>
      </DashboardHeader>

      {isLoading ? (
        <div
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          role="status"
          aria-label="Loading customers"
        >
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} aria-hidden="true">
              <CardContent className="space-y-4 p-4">
                <div className="flex items-center gap-3">
                  <div className="skeleton-shimmer h-10 w-10 shrink-0 rounded-full bg-surface-secondary" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="skeleton-shimmer h-4 w-36 max-w-full rounded bg-surface-secondary" />
                    <div className="skeleton-shimmer h-3 w-28 rounded bg-surface-secondary" />
                  </div>
                </div>
                <div className="flex items-center justify-between border-t pt-3">
                  <div className="skeleton-shimmer h-3 w-24 rounded bg-surface-secondary" />
                  <div className="skeleton-shimmer h-7 w-20 rounded bg-surface-secondary" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : isError && !data ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <p className="text-muted" role="alert">
              {error.message || "Could not load customers."}
            </p>
            <Button variant="outline" onClick={() => void refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : customers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-muted">
              {search ? "No customers match your search" : "No customers found"}
            </p>
            {!search && (
              <p className="text-sm text-muted">Create your first customer to get started</p>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <div
            ref={listRef}
            role="region"
            aria-label="Customer list"
          >
            <div
              style={{
                height: Math.max(
                  0,
                  rowVirtualizer.getTotalSize() - scrollMargin
                ),
                position: "relative",
              }}
            >
              {virtualRows.map((virtualRow) => {
                const row = customerRows[virtualRow.index];
                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={rowVirtualizer.measureElement}
                    className="grid grid-cols-1 gap-3 pb-3 sm:grid-cols-2 lg:grid-cols-3"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      transform: `translateY(${virtualRow.start - scrollMargin}px)`,
                    }}
                  >
                    {row ? (
                      row.map((customer) => {
                        const hasPhone = Boolean(
                          customer.mobile &&
                            !customer.mobile.startsWith("no-phone_")
                        );
                        const linkedPhone =
                          customer.linkedCustomer?.mobile &&
                          !customer.linkedCustomer.mobile.startsWith("no-phone_")
                            ? customer.linkedCustomer.mobile
                            : null;
                        const displayPhone = hasPhone
                          ? customer.mobile
                          : linkedPhone;

                        return (
                          <Link
                            key={customer.id}
                            href={`/dashboard/customers/${customer.id}`}
                            className="block h-full"
                          >
                            <Card className="h-full cursor-pointer transition-shadow hover:shadow-md">
                              <CardHeader className="pb-2">
                                <div className="flex items-start justify-between gap-2">
                                  <CardTitle className="text-base leading-tight">
                                    {customer.name}
                                  </CardTitle>
                                  {Boolean(customer.orders?.length) && (
                                    <Badge variant="secondary">
                                      {customer.orders?.length}
                                    </Badge>
                                  )}
                                </div>
                              </CardHeader>
                              <CardContent className="space-y-1 text-xs text-muted">
                                <div className="flex items-center gap-2">
                                  <Phone className="h-3 w-3 shrink-0" />
                                  {displayPhone ? (
                                    <span>
                                      {displayPhone}
                                      {!hasPhone && (
                                        <span className="ml-1 text-[10px] opacity-60">
                                          (
                                          {customer.linkedCustomer?.name.split(
                                            " "
                                          )[0]}
                                          )
                                        </span>
                                      )}
                                    </span>
                                  ) : (
                                    <span className="italic">No phone</span>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          </Link>
                        );
                      })
                    ) : isFetchNextPageError ? (
                      <div
                        className="col-span-full flex items-center justify-center gap-3 rounded-lg border border-border p-4 text-sm text-muted"
                        role="alert"
                      >
                        <span>Could not load more customers.</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void fetchNextPage()}
                        >
                          Retry
                        </Button>
                      </div>
                    ) : (
                      Array.from({ length: columnCount }).map((_, index) => (
                        <Card
                          key={index}
                          className="skeleton-shimmer"
                          aria-hidden="true"
                        >
                          <CardContent className="h-28 pt-6" />
                        </Card>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <p className="text-right text-xs text-muted" aria-live="polite">
            Showing {customers.length} of {total}
            {isFetchingNextPage ? " · Loading more..." : ""}
          </p>
        </>
      )}
    </div>
  );
}
