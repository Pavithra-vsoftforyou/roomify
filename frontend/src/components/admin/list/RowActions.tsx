"use client";

import { ToggleLeft, ToggleRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** The Actions cell: icon buttons in a row, right-aligned, the same size everywhere. */
export function RowActions({ children }: { children: ReactNode }) {
  return <div className="inline-flex items-center gap-1">{children}</div>;
}

interface RowActionButtonProps {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
  tone?: "neutral" | "positive" | "negative";
}

const TONE_CLASSES = {
  neutral: "text-muted hover:bg-canvas hover:text-ink",
  positive: "text-positive hover:bg-positive-soft",
  negative: "text-negative hover:bg-negative-soft",
} as const;

export function RowActionButton({ label, icon: Icon, onClick, disabled = false, tone = "neutral" }: RowActionButtonProps) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={`grid size-9 place-items-center rounded-lg transition-colors disabled:opacity-50 ${TONE_CLASSES[tone]}`}>
      <Icon aria-hidden className="size-5" />
    </button>
  );
}

interface ActiveToggleProps {
  active: boolean;
  /** What the row is, for the tooltip: "Roomify Grand Azure". */
  subject: string;
  disabled?: boolean;
  onToggle: (next: boolean) => void;
}

/**
 * One switch icon for every Activate/Deactivate action: green and "on" while the item is active
 * (clicking deactivates it), grey and "off" while inactive (clicking activates it).
 */
export function ActiveToggle({ active, subject, disabled, onToggle }: ActiveToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={`${active ? "Deactivate" : "Activate"} ${subject}`}
      title={active ? "Deactivate" : "Activate"}
      disabled={disabled}
      onClick={() => onToggle(!active)}
      className={`grid size-9 place-items-center rounded-lg transition-colors disabled:opacity-50 ${active ? "text-positive hover:bg-negative-soft hover:text-negative" : "text-muted hover:bg-positive-soft hover:text-positive"}`}
    >
      {active ? <ToggleRight aria-hidden className="size-6" /> : <ToggleLeft aria-hidden className="size-6" />}
    </button>
  );
}
