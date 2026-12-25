import type { LucideIcon } from "lucide-react";
import { formatNumber } from "@/lib/format";

interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  detail?: string;
  /** Adds a bar showing `value` as a share of this total. */
  total?: number;
}

export function StatCard({ label, value, icon: Icon, detail, total }: StatCardProps) {
  return (
    <div className="flex flex-col rounded-xl border border-line bg-surface p-4 sm:p-5">
      <dt className="flex items-center justify-between gap-3 text-sm text-muted">
        {label}
        <Icon aria-hidden className="size-4.5 shrink-0" />
      </dt>
      <dd className="mt-3 flex flex-1 flex-col">
        <span className="text-3xl font-semibold tracking-tight">{formatNumber(value)}</span>
        {total !== undefined && total > 0 && (
          <span aria-hidden className="mt-3 block h-1.5 overflow-hidden rounded-full bg-accent-soft">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${(value / total) * 100}%` }} />
          </span>
        )}
        {detail && <span className="mt-2 text-sm text-muted">{detail}</span>}
      </dd>
    </div>
  );
}
