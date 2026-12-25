"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DestinationInput } from "@/components/hotel/DestinationInput";
import { GuestsPicker } from "@/components/hotel/GuestsPicker";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { calculateNights } from "@/lib/dates";
import { DEFAULT_PARTY, searchQuery, type Party } from "@/lib/search";

interface HeroSearchProps {
  /** Computed on the server so the client never reads the clock during prerender. */
  today: string;
  defaultCheckIn: string;
  defaultCheckOut: string;
}

const FIELD_CLASSES = "flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3";
const LABEL_CLASSES = "block text-[0.6rem] font-bold tracking-[0.15em] text-muted uppercase";
const INPUT_CLASSES = "mt-0.5 w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted/70";

/** Search card on the home hero. Sends the visitor to /properties with their choices in the URL. */
export function HeroSearch({ today, defaultCheckIn, defaultCheckOut }: HeroSearchProps) {
  const router = useRouter();
  const [destination, setDestination] = useState("");
  const [dates, setDates] = useState({ checkIn: defaultCheckIn, checkOut: defaultCheckOut });
  const [party, setParty] = useState<Party>(DEFAULT_PARTY);

  function search(event: FormEvent) {
    event.preventDefault();
    const { checkIn, checkOut } = dates;
    const nights = checkIn && checkOut ? calculateNights(checkIn, checkOut) : 0;
    const stay = nights > 0 ? { checkIn, checkOut, nights } : null;
    router.push(`/properties?${searchQuery({ q: destination.trim(), stay, ...party })}`);
  }

  return (
    <form
      onSubmit={search}
      aria-label="Search stays"
      className="grid gap-3 rounded-2xl bg-surface p-3 text-ink shadow-xl md:grid-cols-2 lg:grid-cols-[1.3fr_2fr_1.1fr_auto]"
    >
      <DestinationInput value={destination} onChange={setDestination} className={FIELD_CLASSES} inputClassName={INPUT_CLASSES} labelClassName={LABEL_CLASSES} />
      <DateRangePicker variant="hero" value={dates} onChange={setDates} minDate={today} className="md:col-span-2 lg:col-span-1" />
      <GuestsPicker value={party} onChange={setParty} />
      <button
        type="submit"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-navy px-8 text-sm font-semibold text-white hover:bg-navy-soft md:col-span-2 lg:col-span-1"
      >
        <Search aria-hidden className="size-4" />
        Search
      </button>
    </form>
  );
}
