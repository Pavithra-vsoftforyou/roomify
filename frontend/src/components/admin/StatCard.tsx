import type { LucideIcon } from "lucide-react";
import { formatNumber } from "@/lib/format";

interface StatCardProps {
  label: string;
  /** A number is formatted with separators. A string, such as money, is shown as given. */
  value: number | string;
  icon: LucideIcon;
  detail?: string;
}

export function StatCard({ label, value, icon: Icon, detail }: StatCardProps) {
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <dt className="flex items-center justify-between gap-3 text-[0.65rem] font-semibold tracking-[0.12em] text-muted uppercase">
        {label}
        <span className="grid size-9 place-items-center rounded-lg bg-navy text-gold">
          <Icon aria-hidden className="size-4" />
        </span>
      </dt>
      <dd className="mt-3">
        <span className="text-3xl font-bold tracking-tight tabular-nums">{typeof value === "number" ? formatNumber(value) : value}</span>
        {detail && <span className="mt-1.5 block text-sm font-medium text-positive">{detail}</span>}
      </dd>
    </div>
  );
}
