"use client";

import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { addDays, calculateNights } from "@/lib/dates";
import { formatNights } from "@/lib/format";

export interface DateRange {
  checkIn: string;
  checkOut: string;
}

interface DateRangePickerProps {
  value: DateRange;
  /** Called only with a complete stay of at least one night. */
  onChange: (range: DateRange) => void;
  /** Today as YYYY-MM-DD, computed on the server so the calendar never reads the clock during prerender. */
  minDate: string;
  /** "hero" sits in the dark home search card; "form" matches the checkout inputs. */
  variant?: "hero" | "form";
  /** Marks both fields as required with a red asterisk. */
  required?: boolean;
  className?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_FORMAT = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const DAY_FORMAT = new Intl.DateTimeFormat("en-US", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

function shiftMonth(month: string, by: number): string {
  const [year, monthIndex] = month.split("-").map(Number) as [number, number];
  const shifted = new Date(Date.UTC(year, monthIndex - 1 + by, 1));
  return shifted.toISOString().slice(0, 10);
}

/** The days of a month, padded at the front with nulls so the first day lands on its weekday. */
function daysOf(month: string): (string | null)[] {
  const [year, monthIndex] = month.split("-").map(Number) as [number, number];
  const first = new Date(Date.UTC(year, monthIndex - 1, 1));
  const count = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
  const padding = Array.from({ length: first.getUTCDay() }, () => null);
  return [...padding, ...Array.from({ length: count }, (_, index) => addDays(month, index))];
}

function formatDay(date: string): string {
  return DAY_FORMAT.format(new Date(`${date}T00:00:00Z`));
}

/**
 * Check-in and check-out fields that open one calendar. The first click picks check-in, the second
 * check-out; past dates are disabled and the nights in between are shaded.
 */
export function DateRangePicker({ value, onChange, minDate, variant = "form", required = false, className = "" }: DateRangePickerProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [draftStart, setDraftStart] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [month, setMonth] = useState(() => monthStart(value.checkIn || minDate));

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) close();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  });

  function close() {
    setOpen(false);
    setDraftStart(null);
    setHovered(null);
  }

  function openAt(field: "checkIn" | "checkOut") {
    setMonth(monthStart(value[field] || value.checkIn || minDate));
    setDraftStart(field === "checkOut" && value.checkIn ? value.checkIn : null);
    setOpen(true);
  }

  function pick(date: string) {
    if (draftStart === null || date <= draftStart) {
      setDraftStart(date);
      return;
    }
    onChange({ checkIn: draftStart, checkOut: date });
    close();
  }

  // While choosing, the range follows the pointer so the guest can see the nights they would get.
  const rangeStart = draftStart ?? value.checkIn;
  const rangeEnd = draftStart ? (hovered && hovered > draftStart ? hovered : null) : value.checkOut;
  const nights = rangeEnd ? calculateNights(rangeStart, rangeEnd) : 0;

  const hero = variant === "hero";
  const fieldClasses = hero
    ? "flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-left hover:border-navy/40 aria-expanded:border-gold"
    : "mt-2 flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm hover:border-navy/40 aria-expanded:border-gold";
  const labelClasses = hero ? "block text-[0.6rem] font-bold tracking-[0.15em] text-muted uppercase" : "block text-sm font-medium";

  const field = (key: "checkIn" | "checkOut", label: string) => (
    <div>
      {!hero && (
        <span className={labelClasses} id={`${id}-${key}-label`}>
          {label}
          {required && <span aria-hidden className="ml-0.5 text-negative">*</span>}
        </span>
      )}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={hero ? undefined : `${id}-${key}-label`}
        onClick={() => (open ? close() : openAt(key))}
        className={fieldClasses}
      >
        <CalendarDays aria-hidden className="size-4 shrink-0 text-muted" />
        <span className="min-w-0 flex-1">
          {hero && (
            <span className={labelClasses}>
              {label}
              {required && <span aria-hidden className="ml-0.5 text-negative">*</span>}
            </span>
          )}
          <span className={`block truncate ${hero ? "mt-0.5 text-sm" : ""} ${value[key] ? "text-ink" : "text-muted/70"}`}>
            {value[key] ? formatDay(value[key]) : "Add date"}
          </span>
        </span>
      </button>
    </div>
  );

  const months = [month, shiftMonth(month, 1)];

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <div className={`grid gap-3 ${hero ? "sm:grid-cols-2" : "gap-5 sm:grid-cols-2"}`}>
        {field("checkIn", hero ? "Check-in" : "Check-In")}
        {field("checkOut", hero ? "Check-out" : "Check-Out")}
      </div>

      {open && (
        <div
          role="dialog"
          aria-label="Choose your stay dates"
          className="absolute top-full left-0 z-40 mt-2 w-full min-w-72 rounded-2xl border border-line bg-surface p-4 text-ink shadow-2xl sm:w-auto sm:min-w-[40rem] sm:p-5"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">
              {draftStart ? "Now choose your check-out date" : "Choose your check-in date"}
            </p>
            <button type="button" onClick={close} aria-label="Close calendar" className="grid size-8 place-items-center rounded-full hover:bg-canvas">
              <X aria-hidden className="size-4" />
            </button>
          </div>

          <div className="relative mt-3 grid gap-6 sm:grid-cols-2">
            <button
              type="button"
              aria-label="Previous month"
              disabled={month <= monthStart(minDate)}
              onClick={() => setMonth((current) => shiftMonth(current, -1))}
              className="absolute top-0 left-0 grid size-8 place-items-center rounded-full border border-line hover:bg-canvas disabled:opacity-30"
            >
              <ChevronLeft aria-hidden className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setMonth((current) => shiftMonth(current, 1))}
              className="absolute top-0 right-0 grid size-8 place-items-center rounded-full border border-line hover:bg-canvas"
            >
              <ChevronRight aria-hidden className="size-4" />
            </button>

            {months.map((visible, index) => (
              <section key={visible} aria-label={MONTH_FORMAT.format(new Date(`${visible}T00:00:00Z`))} className={index === 1 ? "hidden sm:block" : ""}>
                <h3 className="h-8 text-center text-sm leading-8 font-semibold">{MONTH_FORMAT.format(new Date(`${visible}T00:00:00Z`))}</h3>
                <div role="grid" className="mt-3 grid grid-cols-7 text-center text-xs">
                  {WEEKDAYS.map((day) => (
                    <span key={day} role="columnheader" className="py-1 font-semibold text-muted">
                      {day}
                    </span>
                  ))}
                  {daysOf(visible).map((date, cell) => {
                    if (!date) return <span key={`pad-${cell}`} aria-hidden />;
                    const past = date < minDate;
                    const isStart = date === rangeStart;
                    const isEnd = rangeEnd !== null && date === rangeEnd;
                    const inRange = rangeEnd !== null && date > rangeStart && date < rangeEnd;
                    const edge = isStart || isEnd;
                    return (
                      <span key={date} role="gridcell" className={`py-0.5 ${inRange ? "bg-gold-soft" : ""} ${isStart && rangeEnd ? "rounded-l-full bg-linear-to-r from-transparent from-50% to-gold-soft to-50%" : ""} ${isEnd ? "rounded-r-full bg-linear-to-l from-transparent from-50% to-gold-soft to-50%" : ""}`}>
                        <button
                          type="button"
                          disabled={past}
                          aria-pressed={edge}
                          aria-label={formatDay(date)}
                          onClick={() => pick(date)}
                          onMouseEnter={() => setHovered(date)}
                          onFocus={() => setHovered(date)}
                          className={`mx-auto grid size-9 place-items-center rounded-full text-sm tabular-nums transition-colors ${
                            edge ? "bg-navy font-semibold text-white" : past ? "cursor-not-allowed text-muted/40 line-through" : date === minDate ? "font-semibold text-gold-ink hover:bg-navy/10" : "hover:bg-navy/10"
                          }`}
                        >
                          {Number(date.slice(8))}
                        </button>
                      </span>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
            <p>
              {rangeEnd ? (
                <>
                  <span className="font-semibold text-ink">{formatDay(rangeStart)}</span> to <span className="font-semibold text-ink">{formatDay(rangeEnd)}</span> • {formatNights(nights)}
                </>
              ) : (
                <>Check-in <span className="font-semibold text-ink">{formatDay(rangeStart)}</span>. Pick the day you leave.</>
              )}
            </p>
            <button type="button" onClick={() => { setDraftStart(null); setHovered(null); }} className="font-medium text-gold-ink hover:underline">
              Start over
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
