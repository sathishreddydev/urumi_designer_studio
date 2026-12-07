import { Check } from "lucide-react";
import { ALL_OUTFIT_STATUSES } from "@/components/outfit-status-badge";
import { formatStatus } from "@/lib/utils";

export function MobileOutfitProgress({ status }: { status: string }) {
  const steps = ALL_OUTFIT_STATUSES;
  const currentIdx = steps.indexOf(status as any);

  return (
    <div className="px-4 py-4 space-y-3">
      <p className="text-xs font-semibold text-muted uppercase tracking-wide">
        Outfit Journey
      </p>
      <div className="space-y-2">
        {steps.map((step, idx) => {
          const isDone = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          const isPending = idx > currentIdx;
          return (
            <div
              key={step}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${isCurrent
                ? "bg-accent/10 border border-accent/20"
                : isPending
                  ? "opacity-40"
                  : ""
                }`}
            >
              <div
                className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${isDone
                  ? "bg-green-100 text-green-700"
                  : isCurrent
                    ? "bg-accent text-accent-foreground"
                    : "bg-surface-secondary text-muted"
                  }`}
              >
                {isDone ? <Check className="h-3 w-3" /> : idx + 1}
              </div>
              <span
                className={`text-xs ${isCurrent
                  ? "font-semibold text-accent"
                  : "text-muted"
                  }`}
              >
                {formatStatus(step)}
              </span>
              {isCurrent && (
                <span className="ml-auto text-[9px] font-semibold text-accent bg-accent/10 px-1.5 py-0.5 rounded-full">
                  Current
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
