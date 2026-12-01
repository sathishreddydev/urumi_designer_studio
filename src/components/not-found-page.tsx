"use client";

import Link from "next/link";
import { ArrowLeft, LayoutDashboard, SearchX } from "lucide-react";
import { buttonVariants } from "@heroui/styles";

interface NotFoundPageProps {
  inDashboard?: boolean;
}

export function NotFoundPage({ inDashboard = false }: NotFoundPageProps) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
          <SearchX className="h-10 w-10" strokeWidth={1.5} />
        </div>

        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-primary">
          Error 404
        </p>
        <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Page not found
        </h1>
        <p className="mx-auto mb-8 max-w-sm text-default-500">
          The page you are looking for may have moved, been removed, or the address may be incorrect.
        </p>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={inDashboard ? "/dashboard" : "/"}
            className={buttonVariants({ size: "lg", variant: "primary" })}
          >
            <LayoutDashboard aria-hidden="true" className="h-4 w-4" />
            {inDashboard ? "Go to dashboard" : "Go home"}
          </Link>
          <Link
            href={inDashboard ? "/dashboard/orders" : "/login"}
            className={buttonVariants({ size: "lg", variant: "outline" })}
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            {inDashboard ? "View orders" : "Back to login"}
          </Link>
        </div>
      </div>
    </div>
  );
}
