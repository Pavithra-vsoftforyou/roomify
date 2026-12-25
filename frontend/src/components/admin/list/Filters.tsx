"use client";

import { X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useListParams } from "@/components/admin/list/useListParams";
import { Select, type SelectOption } from "@/components/ui/Select";

export const FILTER_LABEL = "block text-xs font-semibold tracking-wide text-muted uppercase";
export const FILTER_INPUT = "mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-gold";

/**
 * The filters above a table: search first, then the dropdowns, with Clear Filters last. One column
 * on phones, two on tablets, a single wrapping row on desktop. Clear keeps sorting and page size.
 */
export function FilterBar({ children, filterKeys }: { children: ReactNode; filterKeys: string[] }) {
  const { params, clear } = useListParams();
  const hasFilters = filterKeys.some((key) => params.get(key));
  return (
    <div className="mb-4 rounded-xl border border-line bg-surface p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
        {children}
        <button
          type="button"
          onClick={() => clear(["sort", "dir", "pageSize"])}
          disabled={!hasFilters}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-line px-3 text-sm font-medium text-muted hover:bg-canvas hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2 lg:col-auto lg:ml-auto"
        >
          <X aria-hidden className="size-4" />
          Clear Filters
        </button>
      </div>
    </div>
  );
}

export type { SelectOption };

/** A dropdown filter. The "all" choice clears the parameter; long lists get a search box. */
export function FilterSelect({ name, label, options, placeholder = "All", className = "", searchable }: { name: string; label: string; options: SelectOption[]; placeholder?: string; className?: string; searchable?: boolean }) {
  const { get, update } = useListParams();
  const id = `filter-${name}`;
  return (
    <div className={`${FILTER_LABEL} min-w-40 flex-1 ${className}`}>
      <label htmlFor={id}>{label}</label>
      <Select
        id={id}
        value={get(name)}
        onChange={(value) => update({ [name]: value })}
        options={[{ value: "", label: placeholder }, ...options]}
        placeholder={placeholder}
        searchable={searchable ?? options.length > 8}
        className="mt-1.5 font-normal normal-case tracking-normal"
      />
    </div>
  );
}

interface FilterTextProps {
  name: string;
  label: string;
  placeholder?: string;
  type?: "text" | "number";
  className?: string;
  min?: number;
}

/** Text and number filters apply when the field loses focus or Enter is pressed, so typing isn't interrupted. */
export function FilterText(props: FilterTextProps) {
  const { get } = useListParams();
  // Remounting on a URL change (such as Clear) resets the draft without an effect.
  return <FilterTextField key={get(props.name)} {...props} current={get(props.name)} />;
}

function FilterTextField({ name, label, placeholder, type = "text", className = "", min, current }: FilterTextProps & { current: string }) {
  const { update } = useListParams();
  const [value, setValue] = useState(current);
  const apply = () => {
    if (value.trim() !== current) update({ [name]: value.trim() });
  };
  return (
    <label className={`${FILTER_LABEL} min-w-36 flex-1 ${className}`}>
      {label}
      <input
        type={type}
        min={min}
        inputMode={type === "number" ? "decimal" : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(event) => setValue(event.target.value)}
        onBlur={apply}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            apply();
          }
        }}
        className={`${FILTER_INPUT} text-ink placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-muted/70`}
      />
    </label>
  );
}

/** Two date inputs. The end date can't be before the start. */
export function FilterDateRange({ fromName = "from", toName = "to", fromLabel = "From", toLabel = "To" }: { fromName?: string; toName?: string; fromLabel?: string; toLabel?: string }) {
  const { get, update } = useListParams();
  const from = get(fromName);
  const to = get(toName);
  return (
    <div className="flex gap-3 sm:col-span-2 lg:col-auto lg:min-w-72 lg:flex-[1.5]">
      <label className={`${FILTER_LABEL} flex-1`}>
        {fromLabel}
        <input type="date" value={from} max={to || undefined} onChange={(event) => update({ [fromName]: event.target.value })} className={`${FILTER_INPUT} text-ink`} />
      </label>
      <label className={`${FILTER_LABEL} flex-1`}>
        {toLabel}
        <input type="date" value={to} min={from || undefined} onChange={(event) => update({ [toName]: event.target.value })} className={`${FILTER_INPUT} text-ink`} />
      </label>
    </div>
  );
}
