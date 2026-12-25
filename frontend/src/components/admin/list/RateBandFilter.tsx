"use client";

import { FILTER_LABEL } from "@/components/admin/list/Filters";
import { useListParams } from "@/components/admin/list/useListParams";
import { Select } from "@/components/ui/Select";

/** Price bands on the normal rate. Each sets minRate and maxRate in the URL. */
export const RATE_BANDS = [
  { value: "under-150", label: "Under 150", min: "", max: "149.99" },
  { value: "150-300", label: "150 – 300", min: "150", max: "300" },
  { value: "300-500", label: "300 – 500", min: "300", max: "500" },
  { value: "over-500", label: "Over 500", min: "500.01", max: "" },
] as const;

export function RateBandFilter() {
  const { get, update } = useListParams();
  const current = RATE_BANDS.find((band) => band.min === get("minRate") && band.max === get("maxRate"))?.value ?? "";
  return (
    <div className={`${FILTER_LABEL} min-w-40 flex-1`}>
      <label htmlFor="filter-rate">Rate</label>
      <Select
        id="filter-rate"
        value={current}
        onChange={(value) => {
          const band = RATE_BANDS.find((item) => item.value === value);
          update({ minRate: band?.min || null, maxRate: band?.max || null });
        }}
        options={[{ value: "", label: "All rates" }, ...RATE_BANDS.map((band) => ({ value: band.value, label: band.label }))]}
        className="mt-1.5 font-normal normal-case tracking-normal"
      />
    </div>
  );
}
