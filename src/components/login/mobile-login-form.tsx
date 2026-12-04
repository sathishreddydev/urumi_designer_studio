"use client";

import Image from "next/image";
import { Scissors } from "lucide-react";
import type { StudioBranding } from "@/lib/tenant-registry/branding";
import { LoginFields } from "./login-fields";

export function MobileLoginForm({ branding }: { branding: StudioBranding | null }) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-white to-purple-300" data-theme="light">
      {/* Top spacer */}
      <div className="flex-1" />

      <div className="flex flex-col items-center px-6 pb-10">
        {/* Logo */}
        <div className="relative mb-5">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-black shadow-lg overflow-hidden">
            {branding?.logoUrl ? (
              <Image
                src={branding.logoUrl}
                alt={`${branding.name} logo`}
                width={80}
                height={80}
                unoptimized
                className="h-full w-full object-contain"
              />
            ) : (
              <Scissors className="h-9 w-9 text-white" />
            )}
          </div>
          <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full bg-green-500 ring-2 ring-white" />
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          {branding?.name || "Urumi by Mounika"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Sign in to manage your production workflow
        </p>

        {/* Shared form fields */}
        <div className="mt-8 w-full">
          <LoginFields />
        </div>
      </div>

      {/* Footer */}
      <div className="pb-8 text-center">
        <p className="text-[11px] text-white">
          Atelier Production Suite&nbsp;•&nbsp;Secure Studio Access
        </p>
      </div>
    </div>
  );
}
