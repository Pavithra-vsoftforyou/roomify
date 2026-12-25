import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "info" | "positive" | "warning" | "negative" | "solid";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-canvas text-muted border-line",
  info: "bg-info-soft text-info-ink border-info-soft",
  positive: "bg-positive-soft text-positive border-positive/30",
  warning: "bg-warning-soft text-warning border-warning/30",
  negative: "bg-negative-soft text-negative border-negative/30",
  solid: "bg-navy text-white border-navy",
};

interface BadgeProps {
  tone: BadgeTone;
  children: ReactNode;
  /** Small-caps status style. */
  uppercase?: boolean;
  /** Shows a dot before the text. */
  dot?: boolean;
}

export function Badge({ tone, children, uppercase = false, dot = false }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${uppercase ? "tracking-wide uppercase" : ""} ${TONE_CLASSES[tone]}`}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
