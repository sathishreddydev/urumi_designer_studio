"use client";

import { DashboardHeader } from "@/app/dashboard/dashboard-header";
import { DashboardLoading } from "@/app/dashboard/dashboard-loading";

import { Suspense } from "react";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { SearchInput } from "@/components/ui/searchInput";
import { FilterChip } from "@/components/filter-chip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar, type DateRange } from "@/components/ui/calendar";
import {
  Plus, Pencil, Trash2, TrendingDown, ChevronLeft, ChevronRight, ChevronDown,
  ShieldAlert, ReceiptText, CalendarDays, Zap,
  Home, Package, Lightbulb, Droplets, Wrench, Truck, Megaphone,
  MoreHorizontal, Hash, ArrowUp,
  Banknote, CreditCard, Smartphone, Landmark, SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── constants ────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { value: "RENT",          label: "Rent",          icon: Home,          darkColor: "text-purple-600", lightBg: "bg-purple-100 dark:bg-purple-900/30" },
  { value: "MATERIAL",      label: "Material",      icon: Package,       darkColor: "text-orange-600", lightBg: "bg-orange-100 dark:bg-orange-900/30" },
  { value: "ELECTRICITY",   label: "Electricity",   icon: Lightbulb,     darkColor: "text-yellow-600", lightBg: "bg-yellow-100 dark:bg-yellow-900/30" },
  { value: "WATER",         label: "Water",         icon: Droplets,      darkColor: "text-blue-600",   lightBg: "bg-blue-100 dark:bg-blue-900/30" },
  { value: "EQUIPMENT",     label: "Equipment",     icon: Zap,           darkColor: "text-cyan-600",   lightBg: "bg-cyan-100 dark:bg-cyan-900/30" },
  { value: "MAINTENANCE",   label: "Maintenance",   icon: Wrench,        darkColor: "text-red-600",    lightBg: "bg-red-100 dark:bg-red-900/30" },
  { value: "TRANSPORT",     label: "Transport",     icon: Truck,         darkColor: "text-green-600",  lightBg: "bg-green-100 dark:bg-green-900/30" },
  { value: "MARKETING",     label: "Marketing",     icon: Megaphone,     darkColor: "text-pink-600",   lightBg: "bg-pink-100 dark:bg-pink-900/30" },
  { value: "MISCELLANEOUS", label: "Miscellaneous", icon: MoreHorizontal,darkColor: "text-gray-600",   lightBg: "bg-gray-100 dark:bg-gray-800/50" },
] as const;

type CategoryValue = typeof CATEGORIES[number]["value"];

const CATEGORY_BADGE_COLORS: Record<string, string> = {
  RENT:          "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  MATERIAL:      "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  ELECTRICITY:   "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  WATER:         "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  EQUIPMENT:     "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  MAINTENANCE:   "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  TRANSPORT:     "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  MARKETING:     "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300",
  MISCELLANEOUS: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
};

const METHODS = [
  { value: "CASH",          label: "Cash",          icon: Banknote,  color: "text-green-600" },
  { value: "UPI",           label: "UPI",           icon: Smartphone,color: "text-purple-600" },
  { value: "BANK_TRANSFER", label: "Bank Transfer", icon: Landmark,  color: "text-blue-600"  },
  { value: "CARD",          label: "Card",          icon: CreditCard,color: "text-orange-600" },
] as const;

const SORT_OPTIONS = [
  { value: "date_desc",   label: "Date (newest first)" },
  { value: "date_asc",    label: "Date (oldest first)" },
  { value: "amount_desc", label: "Amount (highest first)" },
  { value: "amount_asc",  label: "Amount (lowest first)" },
] as const;

type SortOption = typeof SORT_OPTIONS[number]["value"];

// ─── helpers ──────────────────────────────────────────────────────────────────

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function dateToYMD(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseLocalDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function monthDateRange(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return {
    from: `${month}-01`,
    to: `${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

function currentMonthDateRange() {
  return { from: `${currentMonth()}-01`, to: localDate() };
}

function initialDateRange(searchParams: URLSearchParams) {
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  if (from || to) {
    return {
      from: from ?? `${currentMonth()}-01`,
      to: to ?? localDate(),
    };
  }

  const legacyMonth = searchParams.get("month");
  return legacyMonth ? monthDateRange(legacyMonth) : currentMonthDateRange();
}

function formatDate(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

// ─── types ────────────────────────────────────────────────────────────────────

interface ExpenditureForm {
  date: string;
  category: string;
  customCategory: string;
  description: string;
  amount: string;
  method: string;
  vendor: string;
  notes: string;
}

const emptyForm = (): ExpenditureForm => ({
  date: localDate(),
  category: "",
  customCategory: "",
  description: "",
  amount: "",
  method: "UPI",
  vendor: "",
  notes: "",
});

type Expenditure = {
  id: string;
  date: string;
  category: CategoryValue;
  customCategory: string | null;
  description: string;
  amount: string;
  method: typeof METHODS[number]["value"];
  vendor: string | null;
  notes: string | null;
};

type ExpenditureResponse = {
  expenditures: Expenditure[];
  total: number;
  totalAmount: string;
  breakdown: { category: Expenditure["category"]; total: string | null }[];
};

type ExpenditureMonthStatsResponse = {
  monthStats: {
    total: number;
    totalAmount: string;
    maxAmount: string | null;
  };
};

// ─── page root ────────────────────────────────────────────────────────────────

export default function ExpendituresPage() {
  return (
    <Suspense fallback={<DashboardLoading variant="list" />}>
      <ExpendituresPageContent />
    </Suspense>
  );
}

function ExpendituresPageContent() {
  const router = useRouter();

  const { data: authData, isLoading: authLoading } = useQuery({
    queryKey: ["auth"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok) throw new Error("Unauthorized");
      return res.json();
    },
  });

  useEffect(() => {
    if (!authLoading && authData?.role && authData.role !== "ADMIN" && authData.role !== "STORE_MANAGER") {
      router.replace("/dashboard");
    }
  }, [authData, authLoading, router]);

  if (authLoading) {
    return <DashboardLoading variant="list" />;
  }

  if (authData?.role !== "ADMIN" && authData?.role !== "STORE_MANAGER") {
    return (
      <div className="flex h-96 items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="flex justify-center">
              <div className="h-12 w-12 rounded-full bg-danger/10 flex items-center justify-center">
                <ShieldAlert className="h-6 w-6 text-danger" />
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-lg">Access Denied</h3>
              <p className="text-sm text-muted mt-2">
                Only administrators and store managers can access expenditure management.
              </p>
            </div>
            <Button onClick={() => router.push("/dashboard")}>Return to Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <ExpendituresContent />;
}

// ─── main content ─────────────────────────────────────────────────────────────

function ExpendituresContent() {
  const queryClient  = useQueryClient();
  const router       = useRouter();
  const pathname     = usePathname();
  const searchParams = useSearchParams();

  const [dateRange, setDateRange] = useState(() => initialDateRange(searchParams));
  const [filterCat, setFilterCat] = useState(searchParams.get("cat")   || "ALL");
  const [search,    setSearch]    = useState(searchParams.get("q")     || "");
  const [sort,      setSort]      = useState<SortOption>("date_desc");
  const [showForm,  setShowForm]  = useState(false);
  const [editId,    setEditId]    = useState<string | null>(null);
  const [deleteId,  setDeleteId]  = useState<string | null>(null);
  const [form,      setForm]      = useState<ExpenditureForm>(emptyForm());
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const [draftDateRange, setDraftDateRange] = useState<DateRange | undefined>();
  const [formDateOpen, setFormDateOpen] = useState(false);

  // ── URL sync ───────────────────────────────────────────────────────────────
  const syncToUrl = useCallback((overrides: Record<string, string> = {}) => {
    const defaultRange = currentMonthDateRange();
    const next = {
      from:  overrides.from !== undefined ? overrides.from : dateRange.from,
      to:    overrides.to   !== undefined ? overrides.to   : dateRange.to,
      cat:   overrides.cat   !== undefined ? overrides.cat   : filterCat,
      q:     overrides.q     !== undefined ? overrides.q     : search,
    };
    const params = new URLSearchParams();
    if (next.from !== defaultRange.from || next.to !== defaultRange.to) {
      params.set("from", next.from);
      params.set("to", next.to);
    }
    if (next.cat   && next.cat   !== "ALL") params.set("cat", next.cat);
    if (next.q     && next.q.trim()) params.set("q", next.q.trim());
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [dateRange, filterCat, search, pathname, router]);

  // ── data fetching ─────────────────────────────────────────────────────────
  const queryKey = ["expenditures", dateRange.from, dateRange.to, filterCat];

  const { data, isLoading, error, refetch } = useQuery<ExpenditureResponse>({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams({ from: dateRange.from, to: dateRange.to, limit: "200" });
      if (filterCat !== "ALL") params.set("category", filterCat);
      const res = await fetch(`/api/expenditures?${params}`);
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to fetch: ${errorText}`);
      }
      return res.json();
    },
  });

  const {
    data: monthStatsData,
    isLoading: isMonthStatsLoading,
    error: monthStatsError,
  } = useQuery<ExpenditureMonthStatsResponse>({
    queryKey: ["expenditure-month-stats", dateRange.from, dateRange.to],
    queryFn: async () => {
      const params = new URLSearchParams({
        from: dateRange.from,
        to: dateRange.to,
        monthStatsOnly: "true",
      });
      const res = await fetch(`/api/expenditures?${params}`);
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to fetch monthly expenditure stats: ${errorText}`);
      }
      return res.json();
    },
  });

  const rawExpenditures = data?.expenditures ?? [];
  const totalAmount     = Number(data?.totalAmount ?? 0);
  const breakdown       = data?.breakdown ?? [];

  // ── client-side search + sort ─────────────────────────────────────────────
  const filteredExpenditures = useMemo(() => {
    let list = rawExpenditures;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (e) =>
          e.description.toLowerCase().includes(q) ||
          (e.vendor?.toLowerCase() ?? "").includes(q) ||
          (e.customCategory?.toLowerCase() ?? "").includes(q) ||
          (e.notes?.toLowerCase() ?? "").includes(q)
      );
    }
    return [...list].sort((a, b) => {
      switch (sort) {
        case "date_desc":   return b.date.localeCompare(a.date) || Number(b.amount) - Number(a.amount);
        case "date_asc":    return a.date.localeCompare(b.date) || Number(a.amount) - Number(b.amount);
        case "amount_desc": return Number(b.amount) - Number(a.amount);
        case "amount_asc":  return Number(a.amount) - Number(b.amount);
        default: return 0;
      }
    });
  }, [rawExpenditures, search, sort]);

  // ── computed stats ────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total   = Number(monthStatsData?.monthStats.totalAmount ?? 0);
    const count   = monthStatsData?.monthStats.total ?? 0;
    const max     = Number(monthStatsData?.monthStats.maxAmount ?? 0);
    const avg     = count ? total / count : 0;
    return { total, count, max, avg };
  }, [monthStatsData?.monthStats]);

  // breakdown sorted by total descending
  const sortedBreakdown = useMemo(
    () => [...breakdown].sort((a, b) => Number(b.total ?? 0) - Number(a.total ?? 0)),
    [breakdown]
  );  // ── mutations ──────────────────────────────────────────────────────────────
  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        date:           form.date,
        category:       form.category,
        customCategory: form.customCategory  || undefined,
        description:    form.description,
        amount:         parseFloat(form.amount),
        method:         form.method,
        vendor:         form.vendor  || undefined,
        notes:          form.notes   || undefined,
      };
      if (editId) {
        const res = await fetch(`/api/expenditures/${editId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`Could not update expenditure (${res.status}). Please try again.`);
        return res.json();
      } else {
        const res = await fetch("/api/expenditures", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`Could not save expenditure (${res.status}). Check the details and try again.`);
        return res.json();
      }
    },
    onSuccess: (saved: Expenditure) => {
      queryClient.invalidateQueries({ queryKey: ["expenditures"] });
      queryClient.invalidateQueries({ queryKey: ["expenditure-month-stats"] });
      if (saved.date < dateRange.from || saved.date > dateRange.to) {
        const savedMonth = saved.date.slice(0, 7);
        const savedRange = savedMonth === currentMonth()
          ? currentMonthDateRange()
          : monthDateRange(savedMonth);
        setDateRange(savedRange);
        syncToUrl(savedRange);
      }
      cancelForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/expenditures/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`Could not delete expenditure (${res.status}). Please try again.`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenditures"] });
      queryClient.invalidateQueries({ queryKey: ["expenditure-month-stats"] });
      setDeleteId(null);
    },
  });

  function handleDateRangeSelect(range: DateRange | undefined) {
    setDraftDateRange(range);
    if (!range?.from || !range.to) return;

    const nextRange = {
      from: dateToYMD(range.from),
      to: dateToYMD(range.to),
    };
    setDateRange(nextRange);
    syncToUrl(nextRange);
    setDateRangeOpen(false);
  }

  function selectCurrentMonthRange() {
    const range = currentMonthDateRange();
    setDateRange(range);
    setDraftDateRange({ from: parseLocalDate(range.from), to: parseLocalDate(range.to) });
    syncToUrl(range);
  }

  function shiftDateRange(direction: -1 | 1) {
    const shiftByMonth = (date: Date) => {
      const targetMonth = new Date(date.getFullYear(), date.getMonth() + direction, 1);
      const lastDay = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate();
      return new Date(targetMonth.getFullYear(), targetMonth.getMonth(), Math.min(date.getDate(), lastDay));
    };
    const range = {
      from: dateToYMD(shiftByMonth(parseLocalDate(dateRange.from))),
      to: dateToYMD(shiftByMonth(parseLocalDate(dateRange.to))),
    };
    setDateRange(range);
    setDraftDateRange({ from: parseLocalDate(range.from), to: parseLocalDate(range.to) });
    syncToUrl(range);
  }

  // ── form helpers ──────────────────────────────────────────────────────────
  function openEdit(exp: Expenditure) {
    setForm({
      date:           exp.date,
      category:       exp.category,
      customCategory: exp.customCategory ?? "",
      description:    exp.description,
      amount:         String(exp.amount),
      method:         exp.method,
      vendor:         exp.vendor  ?? "",
      notes:          exp.notes   ?? "",
    });
    setEditId(exp.id);
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditId(null);
    setForm(emptyForm());
    setFormDateOpen(false);
    saveMutation.reset();
  }

  // ── derived UI state ──────────────────────────────────────────────────────
  const currentRange = currentMonthDateRange();
  const dateRangeLabel = `${formatDate(dateRange.from)} – ${formatDate(dateRange.to)}`;
  const isCurrentMonthRange = dateRange.from === currentRange.from && dateRange.to === currentRange.to;
  const selectedCat    = CATEGORIES.find((c) => c.value === filterCat);
  const hasFilters     = filterCat !== "ALL" || search.trim() !== "";

  const expenditureColumns: DataTableColumn<Expenditure>[] = [
    {
      id: "date",
      header: "Date",
      cellClassName: "whitespace-nowrap text-xs text-muted",
      renderCell: (exp) => <time dateTime={exp.date}>{formatDate(exp.date)}</time>,
    },
    {
      id: "description",
      header: "Description",
      isRowHeader: true,
      cellClassName: "max-w-[180px]",
      renderCell: (exp) => (
        <ExpandableCellText
          text={exp.description}
          label="description"
          className="max-w-[160px] font-medium"
        />
      ),
    },
    {
      id: "category",
      header: "Category",
      cellClassName: "whitespace-nowrap",
      renderCell: (exp) => {
        const category = CATEGORIES.find((item) => item.value === exp.category);
        const Icon = category?.icon;
        return (
          <span className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium",
            CATEGORY_BADGE_COLORS[exp.category]
          )}>
            {Icon && <Icon aria-hidden="true" className={cn("h-3 w-3", category.darkColor)} />}
            {exp.customCategory || category?.label || exp.category}
          </span>
        );
      },
    },
    {
      id: "method",
      header: "Payment method",
      cellClassName: "whitespace-nowrap text-xs",
      renderCell: (exp) => {
        const method = METHODS.find((item) => item.value === exp.method);
        const Icon = method?.icon;
        return (
          <span className="inline-flex items-center gap-1.5">
            {Icon && <Icon aria-hidden="true" className={cn("h-3.5 w-3.5", method.color)} />}
            {method?.label ?? exp.method}
          </span>
        );
      },
    },
    {
      id: "vendor",
      header: "Vendor / paid to",
      cellClassName: "max-w-[150px] truncate text-xs text-muted",
      renderCell: (exp) => exp.vendor || "—",
    },
    {
      id: "notes",
      header: "Notes",
      cellClassName: "max-w-[160px] text-xs text-muted",
      renderCell: (exp) => exp.notes ? (
        <ExpandableCellText text={exp.notes} label="notes" className="max-w-[180px] text-muted" />
      ) : "—",
    },
    { 
      id: "amount",
      header: "Amount",
      headerClassName: "text-right",
      cellClassName: "whitespace-nowrap text-right font-semibold tabular-nums",
      renderCell: (exp) => `₹${Number(exp.amount).toLocaleString("en-IN")}`,
    },
    {
      id: "actions",
      header: "Actions",
      headerClassName: "text-right",
      cellClassName: "whitespace-nowrap text-right",
      renderCell: (exp) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted hover:text-foreground"
            aria-label={`Edit ${exp.description}`}
            onClick={() => openEdit(exp)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted hover:text-danger"
            aria-label={`Delete ${exp.description}`}
            onClick={() => { deleteMutation.reset(); setDeleteId(exp.id); }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-w-0 space-y-4">

      {/* ── Page header ── */}
      <DashboardHeader className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold leading-tight sm:text-2xl">Expenditures</h1>
          <p className="text-xs text-muted">Track store expenses — rent, materials &amp; more</p>
        </div>
        <Button
          size="sm"
          className="shrink-0"
          onClick={() => { cancelForm(); setShowForm(true); }}
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Add Expenditure</span>
          <span className="sm:hidden">Add</span>
        </Button>
      </DashboardHeader>

      {/* ── Add / Edit dialog ── */}
      <Dialog
        open={showForm}
        onOpenChange={(open) => {
          if (!open && !saveMutation.isPending) cancelForm();
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl font-sans">
          <DialogHeader>
            <DialogTitle>{editId ? "Edit expenditure" : "Add expenditure"}</DialogTitle>
            <DialogDescription>
              Record the amount, category and payment details for this store expense.
            </DialogDescription>
          </DialogHeader>
          <form
            className="min-w-0 space-y-4 font-sans"
            onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }}
          >
            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="exp-date">Date <span className="text-danger">*</span></Label>
                <Popover open={formDateOpen} onOpenChange={setFormDateOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      id="exp-date"
                      type="button"
                      variant="outline"
                      aria-label="Choose expense date"
                      className="w-full flex justify-start gap-2 text-left font-normal"
                    >
                      <CalendarDays className="h-4 w-4 text-muted" />
                      {formatDate(form.date)}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-auto border border-border bg-background p-2 shadow-lg">
                    <Calendar
                      mode="single"
                      selected={new Date(`${form.date}T00:00:00`)}
                      defaultMonth={new Date(`${form.date}T00:00:00`)}
                      onSelect={(date) => {
                        if (!date) return;
                        const selectedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
                        setForm({ ...form, date: selectedDate });
                        setFormDateOpen(false);
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="exp-category">Category <span className="text-danger">*</span></Label>
                <SelectField
                  variant="secondary"
                  value={form.category}
                  onChange={(cat) => setForm({ ...form, category: cat, customCategory: cat === "MISCELLANEOUS" ? form.customCategory : "" })}
                  isRequired
                  placeholder="Choose a category"
                  triggerId="exp-category"
                  options={CATEGORIES.map((c) => ({
                    id: c.value,
                    textValue: c.label,
                    content: (
                      <span className="flex items-center gap-2">
                        <c.icon className={cn("h-3.5 w-3.5", c.darkColor)} />
                        {c.label}
                      </span>
                    ),
                  }))}
                />
              </div>
              {form.category === "MISCELLANEOUS" && (
                <div className="min-w-0 space-y-1.5 sm:col-span-2">
                  <Label htmlFor="exp-custom-cat">Expense type <span className="text-muted">(optional)</span></Label>
                  <Input
                    variant="secondary"
                    id="exp-custom-cat"
                    value={form.customCategory}
                    maxLength={100}
                    onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
                    placeholder="e.g. Staff refreshments"
                  />
                </div>
              )}
              <div className="min-w-0 space-y-1.5 sm:col-span-2">
                <Label htmlFor="exp-description">Description <span className="text-danger">*</span></Label>
                <Input
                  variant="secondary"
                  id="exp-description"
                  required
                  maxLength={250}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="e.g. Monthly shop rent or silk fabric purchase"
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="exp-amount">Amount (₹) <span className="text-danger">*</span></Label>
                <Input
                  variant="secondary"
                  id="exp-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="exp-method">Payment method</Label>
                <SelectField
                  variant="secondary"
                  value={form.method}
                  onChange={(method) => setForm({ ...form, method })}
                  triggerId="exp-method"
                  options={METHODS.map((m) => ({
                    id: m.value,
                    textValue: m.label,
                    content: (
                      <span className="flex items-center gap-2">
                        <m.icon className={cn("h-3.5 w-3.5", m.color)} />
                        {m.label}
                      </span>
                    ),
                  }))}
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="exp-vendor">Vendor / paid to <span className="text-muted">(optional)</span></Label>
                <Input
                  variant="secondary"
                  id="exp-vendor"
                  maxLength={150}
                  value={form.vendor}
                  onChange={(e) => setForm({ ...form, vendor: e.target.value })}
                  placeholder="Landlord or supplier"
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="exp-notes">Notes <span className="text-muted">(optional)</span></Label>
                <Textarea
                  variant="secondary"
                  id="exp-notes"
                  className="min-h-10"
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Additional details"
                />
              </div>
            </div>
            {saveMutation.error && (
              <p className="text-sm text-danger" role="alert">{saveMutation.error.message}</p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={cancelForm} disabled={saveMutation.isPending}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saveMutation.isPending || !form.category || !form.description.trim() || !form.amount || Number(form.amount) <= 0}
              >
                {saveMutation.isPending ? "Saving…" : editId ? "Save changes" : "Save expenditure"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Date range filter ── */}
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex w-full min-w-0 max-w-[320px] items-center gap-1 rounded-2xl border border-border bg-background px-2 shadow-sm">
          <Button
            variant="ghost"
            size="icon"
            type="button"
            aria-label="Previous date range"
            onClick={() => shiftDateRange(-1)}
            className="size-9 shrink-0 rounded-full p-0 text-muted hover:bg-surface-secondary"
          >
            <ChevronLeft className="size-5" />
          </Button>
          <Popover
            open={dateRangeOpen}
            onOpenChange={(open) => {
              setDateRangeOpen(open);
              if (open) {
                setDraftDateRange({
                  from: parseLocalDate(dateRange.from),
                  to: parseLocalDate(dateRange.to),
                });
              }
            }}
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                aria-label="Choose date range"
                className="flex h-9 min-w-0 flex-1 flex-row items-center justify-center gap-2 overflow-hidden rounded-lg px-2 text-sm font-semibold leading-none text-foreground hover:bg-surface-secondary"
              >
                <CalendarDays className="size-5 shrink-0 text-muted" />
                <span className="min-w-0 truncate whitespace-nowrap">{dateRangeLabel}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="center" className="w-auto border border-border bg-background p-2 shadow-lg">
              <Calendar
                mode="range"
                selected={draftDateRange}
                defaultMonth={draftDateRange?.from ?? parseLocalDate(dateRange.from)}
                onRangeDragSelect={handleDateRangeSelect}
                onSelect={handleDateRangeSelect}
              />
            </PopoverContent>
          </Popover>
          <Button
            variant="ghost"
            size="icon"
            type="button"
            aria-label="Next date range"
            onClick={() => shiftDateRange(1)}
            className="size-9 shrink-0 rounded-full p-0 text-muted hover:bg-surface-secondary"
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>

        {!isCurrentMonthRange && (
          <button
            type="button"
            className="self-start text-sm text-accent underline underline-offset-2 hover:text-accent/80 sm:self-auto"
            onClick={selectCurrentMonthRange}
          >
            This month
          </button>
        )}

      </div>

      {/* ── Stats cards ── */}
      {monthStatsError ? (
        <p className="text-sm text-danger" role="alert">
          Could not load expenditure stats: {monthStatsError.message}
        </p>
      ) : isMonthStatsLoading ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="status" aria-label="Loading expense totals">
          {[1,2,3,4].map((i) => (
            <div key={i} aria-hidden="true" className="space-y-3 rounded-xl border bg-surface p-4">
              <div className="flex items-center gap-2">
                <div className="skeleton-shimmer h-4 w-4 rounded bg-surface-secondary" />
                <div className="skeleton-shimmer h-3 w-28 max-w-full rounded bg-surface-secondary" />
              </div>
              <div className="skeleton-shimmer h-6 w-24 rounded bg-surface-secondary" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatCard
            label={`Total — ${dateRangeLabel}`}
            value={`₹${stats.total.toLocaleString("en-IN")}`}
            icon={<TrendingDown className="h-4 w-4" />}
            colorClass="text-danger"
          />
          <StatCard
            label="No. of expenses"
            value={String(stats.count)}
            icon={<Hash className="h-4 w-4" />}
            colorClass="text-accent"
          />
          <StatCard
            label="Largest expense"
            value={stats.max ? `₹${stats.max.toLocaleString("en-IN")}` : "—"}
            icon={<ArrowUp className="h-4 w-4" />}
            colorClass="text-orange-600"
          />
          <StatCard
            label="Average expense"
            value={stats.avg ? `₹${Math.round(stats.avg).toLocaleString("en-IN")}` : "—"}
            icon={<TrendingUp className="h-4 w-4" />}
            colorClass="text-green-600"
          />
        </div>
      )}

      {/* ── Search + filters + sort bar ── */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <SearchInput
            placeholder="Search expenses…"
            value={search}
            onChange={(v) => { setSearch(v); syncToUrl({ q: v }); }}
            className="flex-1"
          />
          <SelectField
            variant="secondary"
            value={sort}
            onChange={(v) => setSort(v as SortOption)}
            className="w-auto shrink-0"
            triggerClassName="h-9 w-auto min-w-[160px] text-xs"
            triggerStartContent={<SlidersHorizontal className="h-3.5 w-3.5 text-muted mr-1" />}
            options={SORT_OPTIONS.map((o) => ({ id: o.value, textValue: o.label, content: o.label }))}
          />
        </div>

        {/* Category filter chips */}
        <div className="-mx-1 min-w-0 overflow-x-auto overflow-y-hidden overscroll-x-contain px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max min-w-full flex-nowrap items-center gap-1.5">
            <FilterChip active={filterCat === "ALL"} onClick={() => { setFilterCat("ALL"); syncToUrl({ cat: "ALL" }); }}>
              All
            </FilterChip>
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              return (
                <FilterChip
                  key={c.value}
                  active={filterCat === c.value}
                  showClearIcon
                  onClick={() => {
                    const next = filterCat === c.value ? "ALL" : c.value;
                    setFilterCat(next);
                    syncToUrl({ cat: next });
                  }}
                >
                  <Icon className="h-3 w-3" />
                  {c.label}
                </FilterChip>
              );
            })}
            {hasFilters && (
              <button
                type="button"
                onClick={() => { setFilterCat("ALL"); setSearch(""); syncToUrl({ cat: "ALL", q: "" }); }}
                className="shrink-0 text-xs text-muted underline underline-offset-2"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── List ── */}
      {error ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <p className="text-danger font-medium">Error loading expenditures</p>
            <p className="text-sm text-muted">{error instanceof Error ? error.message : "Unknown error"}</p>
            <Button variant="outline" onClick={() => refetch()} className="mt-2">Try again</Button>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-2" role="status" aria-label="Loading expenses">
          {[1,2,3,4,5].map((i) => (
            <div key={i} aria-hidden="true" className="flex items-center justify-between gap-4 rounded-xl border bg-surface p-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="skeleton-shimmer h-9 w-9 shrink-0 rounded-lg bg-surface-secondary" />
                <div className="min-w-0 space-y-2">
                  <div className="skeleton-shimmer h-4 w-40 max-w-full rounded bg-surface-secondary" />
                  <div className="skeleton-shimmer h-3 w-28 rounded bg-surface-secondary" />
                </div>
              </div>
              <div className="skeleton-shimmer h-5 w-20 shrink-0 rounded bg-surface-secondary" />
            </div>
          ))}
        </div>
      ) : filteredExpenditures.length === 0 ? (
        <EmptyState
          filterCat={filterCat}
          search={search}
          selectedCat={selectedCat}
          ml={dateRangeLabel}
          onAdd={() => { cancelForm(); setShowForm(true); }}
          onClear={() => { setFilterCat("ALL"); setSearch(""); syncToUrl({ cat: "ALL", q: "" }); }}
        />
      ) : (
        <div className="min-w-0 max-w-full overflow-hidden rounded-xl border border-border bg-background">
          <DataTable<Expenditure>
            ariaLabel="Expenditures"
            rows={filteredExpenditures}
            columns={expenditureColumns}
            getRowKey={(exp) => exp.id}
            tableClassName="min-w-[900px] text-xs"
            rowClassName="hover:bg-surface-secondary/30"
            pagination="client"
            defaultPageSize={25}
          />
        </div>
      )}

      {/* ── Delete dialog ── */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this expenditure?</AlertDialogTitle>
            <AlertDialogDescription>
              {rawExpenditures.find((e) => e.id === deleteId)?.description
                ? `"${rawExpenditures.find((e) => e.id === deleteId)?.description}" will be permanently deleted. This action cannot be undone.`
                : "This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteMutation.error && (
            <p className="text-sm text-danger" role="alert">{deleteMutation.error.message}</p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-danger-foreground"
              disabled={deleteMutation.isPending}
              onClick={(e) => { e.preventDefault(); if (deleteId) deleteMutation.mutate(deleteId); }}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ─── StatCard ─────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  icon,
  colorClass,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  colorClass?: string;
}) {
  return (
    <Card>
      <CardContent className="px-2 py-2 sm:px-4 sm:py-3.5">
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <p className="text-[9px] sm:text-[10px] uppercase tracking-wide text-muted truncate">{label}</p>
          <span className={cn("shrink-0 [&>svg]:h-3 [&>svg]:w-3 sm:[&>svg]:h-4 sm:[&>svg]:w-4", colorClass)}>{icon}</span>
        </div>
        <p className="text-sm font-bold leading-tight sm:text-lg truncate">{value}</p>
      </CardContent>
    </Card>
  );
}

function ExpandableCellText({
  text,
  label,
  className,
}: {
  text: string;
  label: string;
  className?: string;
}) {
  const textRef = useRef<HTMLSpanElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  const measureTruncation = useCallback(() => {
    const element = textRef.current;
    if (element) setIsTruncated(element.scrollWidth > element.clientWidth);
  }, []);

  useEffect(() => {
    const element = textRef.current;
    if (!element) return;

    measureTruncation();
    const observer = new ResizeObserver(measureTruncation);
    observer.observe(element);
    return () => observer.disconnect();
  }, [measureTruncation, text]);

  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)}>
      <span ref={textRef} className="block min-w-0 flex-1 truncate">
        {text}
      </span>
      {isTruncated && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="flex h-6 w-6 shrink-0 items-center justify-center p-0 leading-none text-muted [&>svg]:block [&>svg]:shrink-0"
              aria-label={`Show full ${label}`}
            >
              <ChevronDown aria-hidden="true" className="m-0 h-3.5 w-3.5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="max-h-[60vh] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-border bg-background p-3 text-sm shadow-lg"
          >
            <p className="whitespace-pre-wrap break-words">{text}</p>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────

function EmptyState({
  filterCat,
  search,
  selectedCat,
  ml,
  onAdd,
  onClear,
}: {
  filterCat: string;
  search: string;
  selectedCat: typeof CATEGORIES[number] | undefined;
  ml: string;
  onAdd: () => void;
  onClear: () => void;
}) {
  const hasFilter = filterCat !== "ALL" || search.trim() !== "";

  return (
    <Card>
      <CardContent className="flex flex-col items-center py-14 text-center">
        <div className="mb-3 rounded-full bg-surface-secondary p-3">
          <ReceiptText className="h-6 w-6 text-muted" />
        </div>
        <p className="font-semibold text-sm">
          {search.trim()
            ? `No results for "${search}"`
            : filterCat !== "ALL"
            ? `No ${selectedCat?.label.toLowerCase() ?? filterCat.toLowerCase()} expenses`
            : "No expenses recorded yet"}
        </p>
        <p className="mt-1 max-w-xs text-xs text-muted">
          {hasFilter
            ? "Try adjusting your search or category filter."
            : `Add an expense to start tracking costs for ${ml}.`}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {hasFilter ? (
            <Button variant="outline" size="sm" onClick={onClear}>Clear filters</Button>
          ) : (
            <Button size="sm" onClick={onAdd}>
              <Plus className="h-4 w-4" /> Add first expense
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
