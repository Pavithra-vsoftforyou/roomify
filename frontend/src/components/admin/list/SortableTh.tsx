"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useListParams } from "@/components/admin/list/useListParams";
import type { SortDir } from "@/types/admin";

interface SortableThProps {
  /** The sort key the backend accepts for this column. */
  field: string;
  children: string;
  /** What the backend sorted by, from the page meta, so the arrow matches even with no URL params. */
  activeSort: string;
  activeDir: SortDir;
  align?: "left" | "right";
  className?: string;
}

const TH_CLASSES = "bg-canvas/60 px-4 py-3.5 text-[0.65rem] font-semibold tracking-[0.12em] whitespace-nowrap text-muted uppercase";

/** A column header that sorts the list. A second click flips the direction. */
export function SortableTh({ field, children, activeSort, activeDir, align = "left", className }: SortableThProps) {
  const { update } = useListParams();
  const isActive = activeSort === field;
  const nextDir: SortDir = isActive && activeDir === "asc" ? "desc" : "asc";
  const Icon = !isActive ? ArrowUpDown : activeDir === "asc" ? ArrowUp : ArrowDown;

  return (
    <th scope="col" aria-sort={isActive ? (activeDir === "asc" ? "ascending" : "descending") : "none"} className={`${TH_CLASSES} ${align === "right" ? "text-right" : ""} ${className ?? ""}`}>
      <button
        type="button"
        onClick={() => update({ sort: field, dir: nextDir }, { resetPage: false })}
        className={`inline-flex items-center gap-1.5 tracking-[0.12em] uppercase hover:text-ink ${isActive ? "text-ink" : ""} ${align === "right" ? "flex-row-reverse" : ""}`}
      >
        {children}
        <Icon aria-hidden className={`size-3.5 ${isActive ? "text-gold-ink" : "text-muted/60"}`} />
      </button>
    </th>
  );
}

/** A plain header for columns that cannot be sorted, in the same style. */
export function PlainTh({ children, align = "left", className }: { children: string; align?: "left" | "right"; className?: string }) {
  return (
    <th scope="col" className={`${TH_CLASSES} ${align === "right" ? "text-right" : ""} ${className ?? ""}`}>
      {children}
    </th>
  );
}
