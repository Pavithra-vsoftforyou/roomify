import { ChevronRight, Clock3, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { HeroSearch } from "@/components/hotel/HeroSearch";
import { PropertyCard } from "@/components/hotel/PropertyCard";
import { ApiErrorNotice } from "@/components/ui/ApiErrorNotice";
import { Skeleton } from "@/components/ui/Skeleton";
import { siteConfig } from "@/config/site";
import { apiGet } from "@/lib/api";
import { defaultStayDates, toDateInput } from "@/lib/dates";
import type { HotelSummary } from "@/types/api";

const REASONS = [
  { icon: ShieldCheck, title: "Best Rate Guarantee", text: "Direct hotel inventory ensures transparent pricing with zero hidden platform fees." },
  { icon: Clock3, title: "Instant Confirmation", text: "Receive your booking reference and receipt immediately upon reservation." },
  { icon: RefreshCw, title: "Flexible Cancellation", text: "Modify or cancel eligible bookings effortlessly straight from your My Bookings page." },
];

export default function HomePage() {
  return (
    <main>
      <section className="bg-navy-deep px-4 pt-16 pb-20 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-[0.6rem] font-bold tracking-[0.18em] text-gold uppercase">
            <Sparkles aria-hidden className="size-3" />
            Curated luxury stays across India
          </p>
          <h1 className="mt-5 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Discover Extraordinary Stays With <span className="text-gold">{siteConfig.name}</span>
          </h1>
          <p className="mt-4 max-w-xl text-white/70">
            From heritage palaces in Madurai to beachfront suites in Chennai. Enjoy seamless booking, transparent pricing, and instant confirmation.
          </p>
          <div className="mt-8">
            <Suspense fallback={<div aria-hidden className="h-20 rounded-2xl bg-surface/90" />}>
              <SearchWithDates />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[0.6rem] font-bold tracking-[0.2em] text-gold-ink uppercase">Handpicked Collection</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">Signature Hotels &amp; Resorts</h2>
          </div>
          <Link href="/properties" className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline">
            View all properties
            <ChevronRight aria-hidden className="size-3.5" />
          </Link>
        </div>
        <Suspense fallback={<SignatureHotelsSkeleton />}>
          <SignatureHotels />
        </Suspense>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 text-center sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight">Why Travelers Choose {siteConfig.name}</h2>
          <p className="mt-2 text-sm text-muted">Seamless technology meets curated hospitality for a stress-free stay.</p>
          <ul className="mt-10 grid gap-5 text-left md:grid-cols-3">
            {REASONS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-xl border border-line bg-canvas p-5">
                <span className="grid size-10 place-items-center rounded-lg bg-navy text-gold">
                  <Icon aria-hidden className="size-4.5" />
                </span>
                <h3 className="mt-5 text-sm font-semibold">{title}</h3>
                <p className="mt-2 text-xs text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}

async function SearchWithDates() {
  await connection(); // The default dates depend on today, so they're filled at request time.
  const { checkIn, checkOut } = defaultStayDates();
  return <HeroSearch today={toDateInput(new Date())} defaultCheckIn={checkIn} defaultCheckOut={checkOut} />;
}

/** The hotels as they are right now, most recently updated first. */
async function SignatureHotels() {
  await connection();
  const result = await apiGet<HotelSummary[]>("/hotels");
  if (!result.ok) {
    return (
      <div className="mt-6 rounded-xl border border-line bg-surface">
        <ApiErrorNotice title="Hotels couldn't be loaded" code={result.code} />
      </div>
    );
  }
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {result.data.map((hotel) => (
        <PropertyCard key={hotel.id} hotel={hotel} />
      ))}
    </div>
  );
}

function SignatureHotelsSkeleton() {
  return (
    <div role="status" aria-label="Loading hotels" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="aspect-[4/5] w-full" />
      ))}
    </div>
  );
}
