"use client";

import { SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { PropertyRow } from "@/components/hotel/PropertyRow";
import { formatMoney, formatNights } from "@/lib/format";
import { formatParty, type SearchContext } from "@/lib/search";
import type { HotelSummary } from "@/types/api";

interface PropertyListProps {
  listings: HotelSummary[];
  search: SearchContext;
}

type GroupKey = "city" | "hotel" | "roomType" | "stars" | "price" | "facility";

interface FilterGroup {
  key: GroupKey;
  legend: string;
  options: { value: string; label: string }[];
  /** Whether a listing matches one chosen option. */
  matches: (hotel: HotelSummary, value: string) => boolean;
}

const PRICE_BANDS: { value: string; label: (currency: string) => string; test: (price: number) => boolean }[] = [
  { value: "under-150", label: (c) => `Under ${formatMoney(150, c)}`, test: (p) => p < 150 },
  { value: "150-200", label: (c) => `${formatMoney(150, c)} to ${formatMoney(200, c)}`, test: (p) => p >= 150 && p < 200 },
  { value: "200-300", label: (c) => `${formatMoney(200, c)} to ${formatMoney(300, c)}`, test: (p) => p >= 200 && p < 300 },
  { value: "over-300", label: (c) => `${formatMoney(300, c)} and above`, test: (p) => p >= 300 },
];

const EMPTY_SELECTION: Record<GroupKey, string[]> = { city: [], hotel: [], roomType: [], stars: [], price: [], facility: [] };

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

function buildGroups(listings: HotelSummary[]): FilterGroup[] {
  const currency = listings[0]?.currency ?? "USD";
  const cities = unique(listings.map((hotel) => hotel.city)).sort();
  const names = listings.map((hotel) => hotel.name).sort();
  return [
    {
      key: "city",
      legend: "City",
      options: cities.map((city) => ({ value: city, label: city })),
      matches: (hotel, value) => hotel.city === value,
    },
    {
      key: "hotel",
      legend: "Hotel",
      options: names.map((name) => ({ value: name, label: name })),
      matches: (hotel, value) => hotel.name === value,
    },
    {
      key: "roomType",
      legend: "Room Type",
      options: unique(listings.flatMap((hotel) => hotel.roomTypeNames)).sort().map((name) => ({ value: name, label: name })),
      matches: (hotel, value) => hotel.roomTypeNames.includes(value),
    },
    {
      key: "stars",
      legend: "Star Rating",
      options: unique(listings.map((hotel) => String(hotel.starRating))).sort((a, b) => Number(b) - Number(a)).map((stars) => ({ value: stars, label: `${stars} Star` })),
      matches: (hotel, value) => String(hotel.starRating) === value,
    },
    {
      key: "price",
      legend: "Price Range",
      options: PRICE_BANDS.map((band) => ({ value: band.value, label: band.label(currency) })),
      matches: (hotel, value) => hotel.fromPrice !== null && (PRICE_BANDS.find((band) => band.value === value)?.test(hotel.fromPrice) ?? false),
    },
    {
      key: "facility",
      legend: "Facilities",
      options: unique(listings.flatMap((hotel) => hotel.amenities)).sort().map((name) => ({ value: name, label: name })),
      matches: (hotel, value) => hotel.amenities.includes(value),
    },
  ];
}

/** Header with the search summary, a checkbox filter panel on the left, and the hotel rows. Filters run in the browser. */
export function PropertyList({ listings, search }: PropertyListProps) {
  const [selected, setSelected] = useState(EMPTY_SELECTION);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const groups = useMemo(() => buildGroups(listings), [listings]);

  const visible = listings.filter((hotel) =>
    groups.every(({ key, matches }) => selected[key].length === 0 || selected[key].some((value) => matches(hotel, value))),
  );
  const activeCount = Object.values(selected).reduce((sum, values) => sum + values.length, 0);

  function toggle(key: GroupKey, value: string) {
    setSelected((current) => ({
      ...current,
      [key]: current[key].includes(value) ? current[key].filter((item) => item !== value) : [...current[key], value],
    }));
  }

  const summary = [
    search.q,
    `${visible.length} ${visible.length === 1 ? "Property" : "Properties"}`,
    search.stay && `${search.stay.checkIn} to ${search.stay.checkOut} (${formatNights(search.stay.nights)})`,
    search.stay && formatParty(search),
  ].filter(Boolean);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">All Available Hotels</h1>
          <p className="mt-1 text-xs text-muted">{summary.join(" • ")}</p>
        </div>
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="hotel-filters"
          onClick={() => setFiltersOpen((open) => !open)}
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium lg:hidden"
        >
          <SlidersHorizontal aria-hidden className="size-4 text-gold-ink" />
          Filters{activeCount > 0 && ` (${activeCount})`}
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[14rem_1fr]">
        <aside
          id="hotel-filters"
          className={`h-fit rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-20 lg:block lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:overscroll-contain ${filtersOpen ? "block" : "hidden"}`}
        >
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal aria-hidden className="size-4 text-gold-ink" />
              Filters
            </h2>
            <button type="button" onClick={() => setSelected(EMPTY_SELECTION)} disabled={activeCount === 0} className="text-xs font-medium text-gold-ink hover:underline disabled:opacity-50">
              Reset
            </button>
          </div>

          {groups.map(({ key, legend, options }) => (
            <div key={key} role="group" aria-labelledby={`filter-${key}`} className="mt-4 border-t border-line pt-4">
              <p id={`filter-${key}`} className="mb-2 text-xs font-semibold">{legend}</p>
              <ul className="space-y-1.5">
                {options.map(({ value, label }) => (
                  <li key={value}>
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs">
                      <input
                        type="checkbox"
                        checked={selected[key].includes(value)}
                        onChange={() => toggle(key, value)}
                        className="size-3.5 shrink-0 accent-navy"
                      />
                      <span className="truncate">{label}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </aside>

        {visible.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted">
            {listings.length === 0 ? "No hotels match your search." : "No hotels match those filters."}
          </p>
        ) : (
          <div className="space-y-5">
            {visible.map((hotel) => (
              <PropertyRow key={hotel.id} hotel={hotel} search={search} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
