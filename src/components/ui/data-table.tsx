"use client";

import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { useMemo, useState } from "react";
import { Pagination } from "@heroui/react";
import { SelectField } from "@/components/ui/select-field";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableContent,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableScrollContainer,
} from "@/components/ui/table";

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;
  headerClassName?: string;
  headerStyle?: CSSProperties;
  isRowHeader?: boolean;
  cellClassName?: string | ((item: T, index: number) => string | undefined);
  cellStyle?: CSSProperties | ((item: T, index: number) => CSSProperties | undefined);
  cellColSpan?: (item: T, index: number) => number | undefined;
  stopRowAction?: boolean;
  onCellClick?: (item: T, index: number, event: MouseEvent<HTMLTableCellElement>) => void;
  renderCell: (item: T, index: number) => ReactNode;
}

// ─── Page-size options ────────────────────────────────────────────────────────

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;
export type PageSizeOption = typeof PAGE_SIZE_OPTIONS[number];
const DEFAULT_PAGE_SIZE: PageSizeOption = 25;

// ─── Pagination modes ─────────────────────────────────────────────────────────
//
// 1. No pagination (default)  — omit `pagination`
//
// 2. Client-side pagination   — pagination="client"
//    DataTable manages page + pageSize internally.
//    Pass `defaultPageSize` to override the default of 25.
//
// 3. Server-side pagination   — pagination="server"
//    Parent owns page, pageSize, and total counts.
//    Pass `controlledPage`, `controlledPageSize`, `controlledTotalPages`,
//    `controlledTotal`, `onPageChange`, and `onPageSizeChange`.

interface BaseDataTableProps<T> {
  ariaLabel: string;
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  getRowKey: (item: T, index: number) => string | number;
  className?: string;
  scrollClassName?: string;
  tableClassName?: string;
  rowClassName?: string | ((item: T, index: number) => string | undefined);
  onRowAction?: (item: T, index: number) => void;
  emptyState?: ReactNode;
  renderEmptyState?: () => ReactNode;
}

interface NoPaginationProps {
  pagination?: never;
  defaultPageSize?: never;
  controlledPage?: never;
  controlledPageSize?: never;
  controlledTotalPages?: never;
  controlledTotal?: never;
  onPageChange?: never;
  onPageSizeChange?: never;
}

interface ClientPaginationProps {
  pagination: "client";
  /** Initial rows-per-page. Defaults to 25. User can change via the footer selector. */
  defaultPageSize?: PageSizeOption;
  controlledPage?: never;
  controlledPageSize?: never;
  controlledTotalPages?: never;
  controlledTotal?: never;
  onPageChange?: never;
  onPageSizeChange?: never;
}

interface ServerPaginationProps {
  pagination: "server";
  defaultPageSize?: never;
  /** Current page (1-indexed), owned by the parent. */
  controlledPage: number;
  /** Current page size, owned by the parent. */
  controlledPageSize: number;
  /** Total number of pages. */
  controlledTotalPages: number;
  /** Total row count for the summary label. */
  controlledTotal: number;
  /** Called when the user navigates to a different page. */
  onPageChange: (page: number) => void;
  /** Called when the user picks a different page size. Page resets to 1. */
  onPageSizeChange: (size: number) => void;
}

type DataTableProps<T> = BaseDataTableProps<T> &
  (NoPaginationProps | ClientPaginationProps | ServerPaginationProps);

// ─── buildPageItems ───────────────────────────────────────────────────────────

function buildPageItems(current: number, total: number): (number | "...")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const items: (number | "...")[] = [1];
  const left  = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2)          items.push("...");
  for (let i = left; i <= right; i++) items.push(i);
  if (right < total - 1) items.push("...");
  items.push(total);
  return items;
}

// ─── PageSizeSelect ───────────────────────────────────────────────────────────

function PageSizeSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (size: number) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-muted whitespace-nowrap">Rows per page</span>
      <SelectField
        variant="secondary"
        size="compact"
        value={String(value)}
        onChange={(v) => onChange(Number(v))}
        placement="bottom end"
        className="w-auto"
        triggerClassName="h-7 w-20 text-xs"
        options={PAGE_SIZE_OPTIONS.map((opt) => ({
          id: String(opt),
          textValue: String(opt),
          content: <span className="text-xs">{opt}</span>,
        }))}
      />
    </div>
  );
}

// ─── DataTable ────────────────────────────────────────────────────────────────

export function DataTable<T>({
  ariaLabel,
  rows,
  columns,
  getRowKey,
  className,
  scrollClassName,
  tableClassName,
  rowClassName,
  onRowAction,
  emptyState,
  renderEmptyState,
  ...paginationProps
}: DataTableProps<T>) {
  // Internal state — only used in "client" mode
  const [clientPage, setClientPage]     = useState(1);
  const [clientPageSize, setClientPageSize] = useState<number>(
    paginationProps.pagination === "client"
      ? (paginationProps.defaultPageSize ?? DEFAULT_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE
  );

  const isClient = paginationProps.pagination === "client";
  const isServer = paginationProps.pagination === "server";

  // ── Active values ─────────────────────────────────────────────────────────
  const activePageSize = isServer
    ? paginationProps.controlledPageSize
    : clientPageSize;

  const clientTotalPages = isClient
    ? Math.max(1, Math.ceil(rows.length / activePageSize))
    : 1;

  const activePage = isServer
    ? paginationProps.controlledPage
    : Math.min(clientPage, clientTotalPages);

  const activeTotalPages = isServer
    ? paginationProps.controlledTotalPages
    : clientTotalPages;

  const activeTotal = isServer
    ? paginationProps.controlledTotal
    : rows.length;

  // ── Handlers ──────────────────────────────────────────────────────────────
  function handlePageChange(p: number) {
    if (isServer) paginationProps.onPageChange(p);
    else          setClientPage(p);
  }

  function handlePageSizeChange(size: number) {
    if (isServer) {
      paginationProps.onPageSizeChange(size);
    } else {
      setClientPageSize(size);
      setClientPage(1); // reset to first page on size change
    }
  }

  // ── Visible rows ──────────────────────────────────────────────────────────
  const visibleRows = useMemo(() => {
    if (!isClient) return rows;
    const start = (activePage - 1) * activePageSize;
    return rows.slice(start, start + activePageSize);
  }, [isClient, rows, activePage, activePageSize]);

  const rowItems = visibleRows.map((item, index) => {
    const globalIndex = isClient ? (activePage - 1) * activePageSize + index : index;
    return {
      id: String(getRowKey(item, globalIndex)),
      item,
      index: globalIndex,
    };
  });

  // ── Footer values ─────────────────────────────────────────────────────────
  const rangeStart = (activePage - 1) * activePageSize + 1;
  const rangeEnd   = Math.min(activePage * activePageSize, activeTotal);

  const hasPagination = isClient || isServer;
  // Show footer whenever pagination is enabled (even page 1) so the size selector is always visible
  const showFooter = hasPagination;
  const showPages  = activeTotalPages > 1;

  const pageItems = buildPageItems(activePage, activeTotalPages);

  return (
    <Table className={cn("w-full", className)}>
      <TableScrollContainer className={cn("w-full overflow-x-auto", scrollClassName)}>
        <TableContent aria-label={ariaLabel} className={cn("w-full text-sm", tableClassName)}>
          <TableHeader columns={columns} className="bg-surface-secondary/50">
            {(column) => (
              <TableHead
                id={column.id}
                isRowHeader={column.isRowHeader}
                className={cn(
                  "whitespace-nowrap px-4 py-3 text-left font-semibold text-muted",
                  column.headerClassName
                )}
                style={column.headerStyle}
              >
                {column.header}
              </TableHead>
            )}
          </TableHeader>

          <TableBody
            items={rowItems}
            renderEmptyState={renderEmptyState ?? (() => emptyState ?? null)}
            className="divide-y divide-border"
          >
            {(row) => (
              <TableRow
                id={row.id}
                columns={columns}
                onAction={onRowAction ? () => onRowAction(row.item, row.index) : undefined}
                className={cn(
                  "border-b border-border/70 last:border-b-0",
                  typeof rowClassName === "function"
                    ? rowClassName(row.item, row.index)
                    : rowClassName
                )}
              >
                {(column) => {
                  const cellClassName =
                    typeof column.cellClassName === "function"
                      ? column.cellClassName(row.item, row.index)
                      : column.cellClassName;
                  const cellStyle =
                    typeof column.cellStyle === "function"
                      ? column.cellStyle(row.item, row.index)
                      : column.cellStyle;

                  return (
                    <TableCell
                      key={column.id}
                      className={cn("px-4 py-3 align-middle", cellClassName)}
                      style={cellStyle}
                      colSpan={column.cellColSpan?.(row.item, row.index)}
                      onClick={(event) => {
                        if (column.stopRowAction) event.stopPropagation();
                        column.onCellClick?.(row.item, row.index, event);
                      }}
                    >
                      {column.renderCell(row.item, row.index)}
                    </TableCell>
                  );
                }}
              </TableRow>
            )}
          </TableBody>
        </TableContent>
      </TableScrollContainer>

      {showFooter && (
        <TableFooter>
          <Pagination size="sm">
            {/* Left: "X to Y of Z" summary */}
            <Pagination.Summary className="text-xs text-muted">
              {activeTotal > 0
                ? `${rangeStart} to ${rangeEnd} of ${activeTotal} results`
                : "No results"}
            </Pagination.Summary>

            {/* Right: page-size selector + page controls */}
            <Pagination.Content className="flex items-center gap-3">

              {/* Page-size dropdown */}
              <PageSizeSelect value={activePageSize} onChange={handlePageSizeChange} />

              {/* Page number controls — only when there is more than 1 page */}
              {showPages && (
                <>
                  <Pagination.Item>
                    <Pagination.Previous
                      isDisabled={activePage === 1}
                      onPress={() => handlePageChange(Math.max(1, activePage - 1))}
                    >
                      <Pagination.PreviousIcon />
                      Prev
                    </Pagination.Previous>
                  </Pagination.Item>

                  {pageItems.map((item, i) =>
                    item === "..." ? (
                      <Pagination.Item key={`ellipsis-${i}`}>
                        <Pagination.Ellipsis />
                      </Pagination.Item>
                    ) : (
                      <Pagination.Item key={item}>
                        <Pagination.Link
                          isActive={item === activePage}
                          onPress={() => handlePageChange(item)}
                        >
                          {item}
                        </Pagination.Link>
                      </Pagination.Item>
                    )
                  )}

                  <Pagination.Item>
                    <Pagination.Next
                      isDisabled={activePage === activeTotalPages}
                      onPress={() => handlePageChange(Math.min(activeTotalPages, activePage + 1))}
                    >
                      Next
                      <Pagination.NextIcon />
                    </Pagination.Next>
                  </Pagination.Item>
                </>
              )}

            </Pagination.Content>
          </Pagination>
        </TableFooter>
      )}
    </Table>
  );
}
