"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useListParams } from "@/components/admin/list/useListParams";
import { Select } from "@/components/ui/Select";
import { PAGE_SIZES } from "@/lib/listQuery";
import { formatNumber } from "@/lib/format";
import type { PageMeta } from "@/types/admin";

/** Page numbers to show: first, last, and a window around the current page, with gaps as null. */
function pageNumbers(page: number, totalPages: number): (number | null)[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => pages.add(n));
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((n) => pages.add(n));
  const sorted = [...pages].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const result: (number | null)[] = [];
  sorted.forEach((n, index) => {
    if (index > 0 && n - (sorted[index - 1] ?? 0) > 1) result.push(null);
    result.push(n);
  });
  return result;
}

const PAGE_BUTTON = "grid min-w-9 place-items-center rounded-lg px-2 py-2 text-sm font-medium tabular-nums disabled:opacity-40";

/** Record count, page size and page controls under every admin table. */
export function Pagination({ meta, noun }: { meta: PageMeta; noun: string }) {
  const { update } = useListParams();
  const first = meta.total === 0 ? 0 : (meta.page - 1) * meta.pageSize + 1;
  const last = Math.min(meta.total, meta.page * meta.pageSize);
  const goTo = (page: number) => update({ page: page === 1 ? null : String(page) }, { resetPage: false });

  return (
    <nav aria-label="Pagination" className="flex flex-col gap-3 border-t border-line px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted">
        {meta.total === 0 ? `No ${noun}` : (
          <>
            Showing <span className="font-semibold text-ink tabular-nums">{formatNumber(first)}–{formatNumber(last)}</span> of{" "}
            <span className="font-semibold text-ink tabular-nums">{formatNumber(meta.total)}</span> {noun}
          </>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-muted">
          Per page
          <Select
            aria-label="Rows per page"
            size="sm"
            value={String(meta.pageSize)}
            onChange={(value) => update({ pageSize: value === "10" ? null : value })}
            options={PAGE_SIZES.map((size) => ({ value: String(size), label: String(size) }))}
            className="w-20 text-ink"
          />
        </label>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => goTo(meta.page - 1)} disabled={meta.page <= 1} className={`${PAGE_BUTTON} inline-flex gap-1 border border-line hover:bg-canvas`}>
            <ChevronLeft aria-hidden className="size-4" />
            Previous
          </button>
          {pageNumbers(meta.page, meta.totalPages).map((page, index) =>
            page === null ? (
              <span key={`gap-${index}`} aria-hidden className="px-1 text-muted">…</span>
            ) : (
              <button
                key={page}
                type="button"
                onClick={() => goTo(page)}
                aria-current={page === meta.page ? "page" : undefined}
                className={`${PAGE_BUTTON} ${page === meta.page ? "bg-navy text-white" : "hover:bg-canvas"}`}
              >
                {page}
              </button>
            ),
          )}
          <button type="button" onClick={() => goTo(meta.page + 1)} disabled={meta.page >= meta.totalPages} className={`${PAGE_BUTTON} inline-flex gap-1 border border-line hover:bg-canvas`}>
            Next
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </nav>
  );
}
