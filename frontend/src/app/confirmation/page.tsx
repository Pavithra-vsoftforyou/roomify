import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApiErrorNotice } from "@/components/ui/ApiErrorNotice";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { formatMoney, formatNights } from "@/lib/format";
import { formatParty } from "@/lib/search";
import { getSession } from "@/lib/session";
import type { BookingDetail } from "@/types/api";

export const metadata: Metadata = { title: "Booking Confirmed" };

export default function ConfirmationPage({ searchParams }: PageProps<"/confirmation">) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-sm sm:p-10">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-positive-soft text-positive">
          <CheckCircle2 aria-hidden className="size-8" />
        </span>
        <h1 className="mt-5 text-3xl font-bold tracking-tight">Booking Confirmed!</h1>
        <Suspense fallback={<Skeleton className="mt-6 h-64 w-full" />}>
          <Receipt searchParams={searchParams} />
        </Suspense>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/my-stays" className="rounded-lg bg-navy px-6 py-3 text-sm font-semibold text-white hover:bg-navy-soft">
            View My Bookings
          </Link>
          <Link href="/" className="rounded-lg border border-line px-6 py-3 text-sm font-semibold hover:bg-canvas">
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}

/** The booking as the database holds it. Only its owner can see it; anyone else gets a 404 from the API. */
async function Receipt({ searchParams }: Pick<PageProps<"/confirmation">, "searchParams">) {
  await connection();
  const [query, session] = await Promise.all([searchParams, getSession()]);
  const reference = typeof query.ref === "string" ? query.ref : "";
  if (!reference) notFound();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/confirmation?ref=${reference}`)}`);

  const result = await apiGet<BookingDetail>(`/bookings/${encodeURIComponent(reference)}`, session.token);
  if (!result.ok && result.code === "NOT_FOUND") notFound();
  if (!result.ok && result.code === "UNAUTHENTICATED") redirect(`/login?next=${encodeURIComponent(`/confirmation?ref=${reference}`)}`);
  if (!result.ok) return <ApiErrorNotice title="The booking couldn't be loaded" code={result.code} />;

  const booking = result.data;
  const rows: { label: string; value: string; className?: string }[] = [
    { label: "Hotel", value: booking.hotel.name, className: "font-semibold" },
    { label: "Room Type", value: `${booking.roomType?.name ?? "Room"} • Room ${booking.roomNumbers.join(", ")}` },
    { label: "Check-in / Out", value: `${booking.checkInDate} → ${booking.checkOutDate} (${formatNights(booking.nights)})` },
    { label: "Guests", value: formatParty(booking, { withRooms: true }) },
    { label: "Idempotency Key", value: booking.idempotencyKey ?? "—", className: "font-mono text-xs text-muted" },
    { label: "Total Payable", value: formatMoney(booking.totalAmount, booking.currency), className: "font-bold text-positive tabular-nums" },
  ];

  return (
    <>
      <p className="mt-2 text-muted">
        A confirmation email has been sent to <span className="font-semibold text-ink">{booking.guestEmail}</span>.
      </p>
      <dl className="mt-8 rounded-xl border border-line bg-canvas p-5 text-left text-sm">
        <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <dt className="text-xs font-bold tracking-wide text-muted uppercase">Booking ID</dt>
          <dd className="rounded-md bg-gold-soft px-3 py-1.5 font-mono font-semibold">{booking.reference}</dd>
        </div>
        {rows.map(({ label, value, className = "" }) => (
          <div key={label} className="flex items-center justify-between gap-4 pt-3">
            <dt className="text-muted">{label}</dt>
            <dd className={`text-right ${className}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-muted">Payment is settled at the hotel on arrival.</p>
    </>
  );
}
