"use client";

import { ChevronDown, Minus, Plus, Users } from "lucide-react";
import { useRef } from "react";
import { formatParty, PARTY_LIMITS, type Party } from "@/lib/search";

interface GuestsPickerProps {
  value: Party;
  onChange: (value: Party) => void;
  className?: string;
}

const ROWS: { key: keyof Party; label: string; hint: string }[] = [
  { key: "adults", label: "Adults", hint: "Ages 13 and over" },
  { key: "children", label: "Children", hint: "Ages 0 to 12" },
  { key: "rooms", label: "Rooms", hint: "Up to 5 per booking" },
];

/** A disclosure with three steppers. Works without JavaScript as a plain open/close panel. */
export function GuestsPicker({ value, onChange, className = "" }: GuestsPickerProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  function step(key: keyof Party, delta: number) {
    const { min, max } = PARTY_LIMITS[key];
    onChange({ ...value, [key]: Math.min(max, Math.max(min, value[key] + delta)) });
  }

  return (
    <details ref={detailsRef} className={`group relative ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 [&::-webkit-details-marker]:hidden">
        <Users aria-hidden className="size-4 shrink-0 text-muted" />
        <span className="min-w-0 flex-1">
          <span className="block text-[0.6rem] font-bold tracking-[0.15em] text-muted uppercase">Guests</span>
          <span className="mt-0.5 block truncate text-sm text-ink">{formatParty(value, { withRooms: true })}</span>
        </span>
        <ChevronDown aria-hidden className="size-4 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="absolute top-full right-0 left-0 z-30 mt-2 min-w-72 rounded-xl border border-line bg-surface p-4 shadow-xl md:left-auto">
        {ROWS.map(({ key, label, hint }) => (
          <div key={key} className="flex items-center justify-between gap-4 py-2.5 not-last:border-b not-last:border-line">
            <span>
              <span className="block text-sm font-medium">{label}</span>
              <span className="block text-xs text-muted">{hint}</span>
            </span>
            <span className="inline-flex items-center gap-3">
              <button
                type="button"
                aria-label={`Fewer ${label.toLowerCase()}`}
                disabled={value[key] <= PARTY_LIMITS[key].min}
                onClick={() => step(key, -1)}
                className="grid size-8 place-items-center rounded-full border border-line hover:bg-canvas disabled:opacity-40"
              >
                <Minus aria-hidden className="size-3.5" />
              </button>
              <span aria-live="polite" className="w-5 text-center text-sm font-semibold tabular-nums">{value[key]}</span>
              <button
                type="button"
                aria-label={`More ${label.toLowerCase()}`}
                disabled={value[key] >= PARTY_LIMITS[key].max}
                onClick={() => step(key, 1)}
                className="grid size-8 place-items-center rounded-full border border-line hover:bg-canvas disabled:opacity-40"
              >
                <Plus aria-hidden className="size-3.5" />
              </button>
            </span>
          </div>
        ))}
        <button
          type="button"
          onClick={() => {
            if (detailsRef.current) detailsRef.current.open = false;
          }}
          className="mt-3 w-full rounded-lg bg-navy py-2 text-sm font-semibold text-white hover:bg-navy-soft"
        >
          Done
        </button>
      </div>
    </details>
  );
}
