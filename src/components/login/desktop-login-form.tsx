"use client";

import Image from "next/image";
import { Scissors, Ruler, ShoppingBag, Quote, Briefcase } from "lucide-react";
import type { StudioBranding } from "@/lib/tenant-registry/branding";
import { LoginFields } from "./login-fields";

export function DesktopLoginForm({ branding }: { branding: StudioBranding | null }) {
  const studioName = branding?.name || "Urumi by Mounika";

  return (
    <div className="flex h-screen overflow-hidden" data-theme="light">

      {/* ── Left branding panel — 40% ── */}
      <div className="relative hidden w-[40%] flex-col bg-gradient-to-b from-purple-700 to-purple-950 md:flex overflow-hidden">

        {/* Decorative circles */}
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-white/5" />
        <div className="absolute top-1/3 -right-20 h-64 w-64 rounded-full bg-white/5" />
        <div className="absolute -bottom-20 left-10 h-72 w-72 rounded-full bg-white/5" />

        <div className="relative flex flex-1 flex-col items-center justify-center px-10 text-white gap-7">

          {/* Logo + name */}
          <div className="flex flex-col items-center gap-4">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white/10 ring-4 ring-white/20 shadow-2xl overflow-hidden">
              {branding?.logoUrl ? (
                <Image
                  src={branding.logoUrl}
                  alt={`${studioName} logo`}
                  width={96}
                  height={96}
                  unoptimized
                  className="h-full w-full object-contain"
                />
              ) : (
                <Scissors className="h-10 w-10 text-white" />
              )}
            </div>
            <div className="text-center">
              <h1 className="text-3xl font-bold tracking-tight">{studioName}</h1>
              <p className="mt-1.5 text-sm text-purple-200 leading-relaxed max-w-xs">
                Your end-to-end atelier management platform —<br />from consultation to delivery.
              </p>
            </div>
          </div>

          {/* Divider */}
          <div className="w-16 border-t border-white/20" />

          {/* Feature grid */}
          <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
            {[
              { icon: <ShoppingBag className="h-5 w-5" />, text: "Orders &\nCustomers" },
              { icon: <Ruler className="h-5 w-5" />,       text: "Production\nTracking" },
              { icon: <Briefcase className="h-5 w-5" />,   text: "Employees &\nPayroll" },
            ].map(({ icon, text }) => (
              <div key={text} className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 py-4 px-2 text-center">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white">
                  {icon}
                </span>
                <span className="text-[11px] font-medium text-purple-100 leading-tight whitespace-pre-line">
                  {text}
                </span>
              </div>
            ))}
          </div>

          {/* Testimonial */}
          <div className="w-full max-w-xs rounded-2xl bg-white/10 px-5 py-4">
            <Quote className="h-4 w-4 text-purple-300 mb-2" />
            <p className="text-sm text-purple-100 italic leading-relaxed">
              "Managing our entire studio — designs, production, and deliveries — has never been this seamless."
            </p>
            <p className="mt-2 text-xs font-semibold text-purple-300">— Studio Team</p>
          </div>

        </div>

        {/* Footer */}
        <p className="relative pb-5 text-center text-xs text-purple-400">
          Atelier Production Suite&nbsp;•&nbsp;Secure Studio Access
        </p>
      </div>

      {/* ── Right login panel — 60% ── */}
      <div className="flex w-full flex-col items-center justify-center overflow-y-auto bg-gradient-to-b from-white to-purple-300 px-8 md:w-[60%] md:px-16 lg:px-24">
        <div className="w-full max-w-md">

          {/* Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
            <p className="mt-1 text-sm text-gray-500">
              Sign in to manage your production workflow
            </p>
          </div>

          {/* Shared form */}
          <LoginFields />

        </div>
      </div>
    </div>
  );
}
