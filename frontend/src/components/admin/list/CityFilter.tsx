"use client";

import { CityPicker } from "@/components/admin/CityPicker";
import { FILTER_LABEL } from "@/components/admin/list/Filters";
import { useListParams } from "@/components/admin/list/useListParams";

/** The city dropdown as a list filter: only cities that exist can be chosen. */
export function CityFilter() {
  const { get, update } = useListParams();
  return (
    <div className={`${FILTER_LABEL} min-w-40 flex-1`}>
      <label htmlFor="filter-city">City</label>
      <CityPicker id="filter-city" value={get("city")} onChange={(city) => update({ city })} allowNew={false} size="md" placeholder="All cities" className="mt-1.5 font-normal normal-case tracking-normal" />
    </div>
  );
}
