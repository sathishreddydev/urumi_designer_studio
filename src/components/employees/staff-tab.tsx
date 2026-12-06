"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { FilterChip } from "@/components/filter-chip";
import { StaffDesktopTable } from "./staff-desktop-table";
import { StaffMobileCards } from "./staff-mobile-cards";
import type { StaffEmployee, StaffResponse, StaffStatusFilter } from "./staff-types";
import { SearchInput } from "../ui/searchInput";

export function StaffTab() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StaffStatusFilter>("all");
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const { data, isLoading, isError, error, refetch } = useQuery<StaffResponse>({
    queryKey: ["employees", "staff", debouncedSearch, statusFilter, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        search: debouncedSearch,
        page: String(page),
        limit: "20",
      });
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await fetch(`/api/employees?${params}`);
      if (!res.ok) throw new Error("Could not load employees");
      return res.json();
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const res = await fetch(`/api/employees/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active }),
      });
      if (!res.ok) throw new Error("Failed to update");
      return res.json();
    },
    onSuccess: (_, { active }) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast({ title: active ? "Employee activated" : "Employee deactivated" });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Failed to update status" });
    },
  });

  const employees = data?.employees ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / 20));
  const hasFilters = !!debouncedSearch || statusFilter !== "all";

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="order-2 flex min-w-0 items-center gap-2 overflow-x-auto sm:order-1 sm:flex-1">
          {(["all", "active", "inactive"] as const).map((status) => (
            <FilterChip
              key={status}
              active={statusFilter === status}
              onClick={() => {
                setStatusFilter(status);
                setPage(1);
              }}
            >
              {status === "all" ? "All" : status === "active" ? "Active" : "Inactive"}
            </FilterChip>
          ))}
        </div>
        <div className="order-1 w-full sm:order-2 sm:w-72 sm:flex-none">
          <SearchInput
            placeholder="Search by name, phone or role…"
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <StaffDesktopTable
        employees={employees}
        employeeCount={total}
        togglePending={toggleMutation.isPending}
        onToggle={(id, active) => toggleMutation.mutate({ id, active })}
        isLoading={isLoading}
        error={error}
        hasFilters={hasFilters}
        onRetry={() => { refetch(); }}
      />

      {isLoading ? (
        <div className="space-y-3 md:hidden">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="skeleton-shimmer"><CardContent className="h-20 pt-6" /></Card>
          ))}
        </div>
      ) : isError ? (
        <Card className="md:hidden">
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <p className="text-sm text-danger" role="alert">Could not load employees. Please try again.</p>
            <Button size="sm" variant="outline" onClick={() => refetch()}>Retry</Button>
          </CardContent>
        </Card>
      ) : (
        <StaffMobileCards
          employees={employees}
          togglePending={toggleMutation.isPending}
          onToggle={(id, active) => toggleMutation.mutate({ id, active })}
        />
      )}
      {!isLoading && !isError && total > 20 && (
        <div className="flex items-center justify-between">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
            Previous
          </Button>
          <span className="text-xs text-muted">Page {page} of {totalPages}</span>
          <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
