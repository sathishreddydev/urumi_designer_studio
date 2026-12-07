"use client";

import { createContext, useContext } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";

interface PortalContextValue {
  data: any;
  token: string;
  searchQuery: string;
  setSearchQuery: Dispatch<SetStateAction<string>>;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalContextProvider({
  value,
  children,
}: {
  value: PortalContextValue;
  children: ReactNode;
}) {
  return (
    <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
  );
}

export function usePortalContext() {
  const context = useContext(PortalContext);
  if (!context) {
    throw new Error("usePortalContext must be used within PortalContextProvider");
  }
  return context;
}
