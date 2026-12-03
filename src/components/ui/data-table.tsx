"use client";

import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableContent,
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

interface DataTableProps<T> {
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
}: DataTableProps<T>) {
  const rowItems = rows.map((item, index) => ({
    id: String(getRowKey(item, index)),
    item,
    index,
  }));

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
    </Table>
  );
}
