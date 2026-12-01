"use client";

import * as React from "react";
import { Table as HeroTable } from "@heroui/react";
import { cn } from "@/lib/utils";

const Table = HeroTable;
const TableScrollContainer = HeroTable.ScrollContainer;
const TableContent = HeroTable.Content;
const TableHeader = HeroTable.Header;
const TableHead = HeroTable.Column;
const TableBody = HeroTable.Body;
const TableRow = HeroTable.Row;
const TableCell = HeroTable.Cell;
const TableFooter = HeroTable.Footer;

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-sm text-muted-foreground", className)}
    {...props}
  />
));
TableCaption.displayName = "TableCaption";

export {
  Table,
  TableScrollContainer,
  TableContent,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableFooter,
  TableCaption,
};
