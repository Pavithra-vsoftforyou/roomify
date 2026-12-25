"use client";

import { useListParams } from "@/components/admin/list/useListParams";
import { Select } from "@/components/ui/Select";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Month and year dropdowns beside the dashboard title. The stats and charts reload for the chosen period. */
export function PeriodFilter({ year, month, years }: { year: number; month: number | null; years: number[] }) {
  const { update } = useListParams();
  return (
    <div className="flex items-center gap-2">
      <Select
        aria-label="Month"
        size="sm"
        value={month ? String(month) : ""}
        onChange={(value) => update({ month: value })}
        options={[{ value: "", label: "All months" }, ...MONTHS.map((name, index) => ({ value: String(index + 1), label: name }))]}
        className="w-40 font-medium"
      />
      <Select
        aria-label="Year"
        size="sm"
        value={String(year)}
        onChange={(value) => update({ year: value })}
        options={years.map((option) => ({ value: String(option), label: String(option) }))}
        className="w-28 font-medium"
      />
    </div>
  );
}
