import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "info" | "positive" | "warning" | "negative";

const DOT_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-muted",
  info: "bg-info",
  positive: "bg-positive",
  warning: "bg-warning",
  negative: "bg-negative",
};

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-xs font-medium whitespace-nowrap">
      <span aria-hidden className={`size-1.5 rounded-full ${DOT_CLASSES[tone]}`} />
      {children}
    </span>
  );
}
