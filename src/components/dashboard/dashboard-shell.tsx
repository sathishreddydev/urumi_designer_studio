"use client";

import type { ReactNode } from "react";
import { RealtimeProvider } from "@/components/realtime-provider";
import { Sidebar } from "@/components/sidebar";
import {
  MobileHeaderVisibilityContext,
  useMobileHeaderVisibility,
} from "@/components/mobile-header-visibility";

type DashboardShellProps = {
  role: string;
  userName: string;
  studioName: string;
  logoUrl: string;
  deactivateAt: string | null;
  children: ReactNode;
};

export function DashboardShell({
  role,
  userName,
  studioName,
  logoUrl,
  deactivateAt,
  children,
}: DashboardShellProps) {
  const { mobileHeaderVisible, scrollContainerRef } =
    useMobileHeaderVisibility();

  return (
    <MobileHeaderVisibilityContext.Provider value={mobileHeaderVisible}>
      <div className="flex h-dvh overflow-hidden">
        <Sidebar
          role={role}
          userName={userName}
          studioName={studioName}
          logoUrl={logoUrl}
          deactivateAt={deactivateAt}
          mobileHeaderVisible={mobileHeaderVisible}
        />
        <main
          ref={scrollContainerRef}
          className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden font-sans text-sm leading-5 scrollbar-hide"
        >
          <RealtimeProvider>
            <div aria-hidden="true" className="h-14 shrink-0 lg:hidden" />
            <div className="max-w-full space-y-3 px-3 pb-3 pt-4 sm:px-4 sm:pb-4 lg:px-6 lg:pb-6 xl:px-8 xl:pb-8">
              {children}
            </div>
          </RealtimeProvider>
        </main>
      </div>
    </MobileHeaderVisibilityContext.Provider>
  );
}
