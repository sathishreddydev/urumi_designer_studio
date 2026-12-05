
import { Card } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SummaryStat {
    label: string;
    value: string | number;
    icon: LucideIcon;
    color?: "green" | "amber" | "cyan" | "blue" | "red" | "purple";
    /** Optional small line rendered below the main value — e.g. "₹12,400 pending" */
    subtitle?: string;
    subtitleColor?: "green" | "amber" | "red" | "muted";
}

interface SummaryStatsProps {
    stats: SummaryStat[];
    className?: string;
}

const iconColors = {
    green:  "text-green-600 dark:text-green-400",
    amber:  "text-amber-600 dark:text-amber-400",
    cyan:   "text-cyan-600 dark:text-cyan-400",
    blue:   "text-blue-600 dark:text-blue-400",
    red:    "text-red-600 dark:text-red-400",
    purple: "text-purple-600 dark:text-purple-400",
};

const subtitleColors = {
    green: "text-green-600 dark:text-green-400",
    amber: "text-amber-600 dark:text-amber-400",
    red:   "text-red-500 dark:text-red-400",
    muted: "text-muted",
};

export function SummaryStats({ stats, className }: SummaryStatsProps) {
    if (stats.length === 0) return null;

    return (
        <Card className={cn("overflow-hidden", className)}>
            <div className="grid grid-cols-2 gap-0 p-3 lg:grid-cols-4">
                {stats.map((stat, index) => {
                    const Icon = stat.icon;
                    return (
                        <div
                            key={`${stat.label}-${index}`}
                            className={cn(
                                "min-w-0 space-y-1 px-3 py-2",
                                index % 2 === 1 && "border-l",
                                index >= 2 && "border-t lg:border-t-0",
                                index > 0 && "lg:border-l",
                            )}
                        >
                            <div className="flex items-center gap-1.5">
                                <Icon
                                    className={cn(
                                        "h-4 w-4 shrink-0",
                                        iconColors[stat.color || "blue"],
                                    )}
                                />
                            </div>

                            <p className="truncate text-lg font-bold tracking-tight">
                                {stat.value}
                            </p>

                            <p className="truncate text-[11px] text-muted">
                                {stat.label}
                            </p>

                            {stat.subtitle && (
                                <p
                                    className={cn(
                                        "truncate text-[11px] font-medium",
                                        subtitleColors[stat.subtitleColor ?? "muted"],
                                    )}
                                >
                                    {stat.subtitle}
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>
        </Card>
    );
}
