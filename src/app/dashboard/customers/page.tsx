"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";
import { Suspense } from "react";
import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/pagination";
import { Plus, Search, Phone, Mail, Link2 } from "lucide-react";
import Link from "next/link";
import { SearchInput } from "@/components/ui/searchInput";

const LIMIT = 20;

export default function CustomersPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <CustomersPageContent />
    </Suspense>
  );
}

function CustomersPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);

  const syncToUrl = useCallback((overrides: Record<string, string> = {}) => {
    const next = {
      search: overrides.search !== undefined ? overrides.search : search,
      page: overrides.page !== undefined ? overrides.page : String(page),
    };
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (Number(next.page) > 1) params.set("page", next.page);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [search, page, pathname, router]);

  const { data, isLoading } = useQuery({
    queryKey: ["customers", search, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      params.set("page", String(page));
      params.set("limit", String(LIMIT));
      const res = await fetch(`/api/customers?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  return (
    <div className="space-y-4">
      <DashboardHeader className="flex items-center justify-between gap-5">
        {/* Customer Title */}
        <div className="shrink-0">
          <h1 className="text-xl font-bold leading-tight sm:text-2xl">
            Customers
          </h1>
          <p className="text-xs text-muted">
            {data?.total || 0} total
          </p>
        </div>

        {/* Search and Add Customer */}
        <div className="flex flex-1 items-center justify-end gap-2">
          <SearchInput
            placeholder="Search customers..."
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
              syncToUrl({ search: value, page: "1" });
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="skeleton-shimmer">
              <CardContent className="h-28 pt-6" />
            </Card>
          ))}
        </div>
      ) : data?.customers?.length === 0 ? (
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data?.customers?.map((customer: any) => {
              const hasPhone = customer.mobile && !customer.mobile.startsWith("no-phone_");
              const linkedPhone = customer.linkedCustomer?.mobile &&
                !customer.linkedCustomer.mobile.startsWith("no-phone_")
                ? customer.linkedCustomer.mobile
                : null;
              const displayPhone = hasPhone ? customer.mobile : linkedPhone;
              return (
                <Link key={customer.id} href={`/dashboard/customers/${customer.id}`}>
                  <Card className="cursor-pointer transition-shadow hover:shadow-md h-full">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base leading-tight">{customer.name}</CardTitle>
                        <div className="flex items-center gap-1 shrink-0">
                          {/* {customer.linkedCustomer && (
                            <span
                              title={`Linked to ${customer.linkedCustomer.name}`}
                              className="inline-flex items-center gap-1 text-[10px] text-muted bg-surface-secondary rounded-full px-1.5 py-0.5"
                            >
                              <Link2 className="h-2.5 w-2.5" />
                              {customer.linkedCustomer.name.split(" ")[0]}
                            </span>
                          )} */}
                          {customer.orders?.length > 0 && (
                            <Badge variant="secondary">{customer.orders.length}</Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-1 text-xs text-muted">
                      <div className="flex items-center gap-2">
                        <Phone className="h-3 w-3 shrink-0" />
                        {displayPhone ? (
                          <span>
                            {displayPhone}
                            {!hasPhone && (
                              <span className="text-[10px] ml-1 opacity-60">
                                ({customer.linkedCustomer.name.split(" ")[0]})
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="italic">No phone</span>
                        )}
                      </div>
                      {/* {customer.email && (
                        <div className="flex items-center gap-2">
                          <Mail className="h-3 w-3 shrink-0" /> {customer.email}
                        </div>
                      )}
                      {customer.occasion && (
                        <Badge variant="outline" className="mt-2">{customer.occasion}</Badge>
                      )} */}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>

          <Pagination page={page} total={data?.total || 0} limit={LIMIT} onPageChange={(p) => { setPage(p); syncToUrl({ page: String(p) }); }} />
        </>
      )}
    </div>
  );
}
