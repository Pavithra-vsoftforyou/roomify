"use client";

import { Lock, UserRound } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { FormError } from "@/components/auth/AuthCard";
import { AvailabilityAlert } from "@/components/booking/AvailabilityAlert";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { RequiredMark } from "@/components/ui/RequiredMark";
import { useToast } from "@/components/ui/Toast";
import { formatMoney } from "@/lib/format";
import { clearPendingBooking, makeIdempotencyKey, savePendingBooking, usePendingBooking, type PendingBooking } from "@/lib/pendingBooking";
import { searchQuery, type SearchContext } from "@/lib/search";
import type { AvailabilityCheck, BookingDetail, HotelDetail, RoomSlot, RoomTypeOffer } from "@/types/api";

interface CheckoutFormProps {
  hotel: HotelDetail;
  offer: RoomTypeOffer;
  search: SearchContext;
  checkIn: string;
  checkOut: string;
  /** Today as YYYY-MM-DD from the server, for the calendar's disabled past dates. */
  today: string;
  /** Whether a session cookie is present. The backend checks it again when the booking is posted. */
  isSignedIn: boolean;
  defaultName: string;
  defaultEmail: string;
  /** The rooms picked by number on the hotel page. */
  selectedRooms: RoomSlot[];
}

interface ApiEnvelope<T> {
  data?: T;
  error?: { code?: string; message?: string };
}

const LABEL_CLASSES = "block text-sm font-medium";
const INPUT_CLASSES = "mt-2 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-muted/70 focus:border-gold";

/** Restores anything typed before a sign-in detour, then renders the form with those values. */
export function CheckoutForm(props: CheckoutFormProps) {
  const pending = usePendingBooking(props.offer.id);
  // Remount when the saved details arrive, so the inputs pick up the restored defaults.
  return <CheckoutFormFields key={pending ? "restored" : "fresh"} {...props} pending={pending} />;
}

function CheckoutFormFields({ hotel, offer, search, checkIn, checkOut, today, isSignedIn, defaultName, defaultEmail, selectedRooms, pending }: CheckoutFormProps & { pending: PendingBooking | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const roomIds = selectedRooms.map((room) => room.id);
  const takenAtLoad = selectedRooms.filter((room) => room.status !== "available").map((room) => room.roomNumber);
  const [unavailable, setUnavailable] = useState<string | null>(
    takenAtLoad.length > 0
      ? describeTakenRooms(hotel.name, takenAtLoad, checkIn, checkOut)
      : offer.availableRooms < search.rooms
        ? describeShortfall(hotel.name, offer.name, offer.availableRooms, search.rooms, checkIn, checkOut)
        : null,
  );
  // Made once per form, so a retried submit can't create a second booking.
  const [idempotencyKey] = useState(() => pending?.idempotencyKey ?? makeIdempotencyKey());

  const total = (offer.quote?.totalAmount ?? 0) * search.rooms;
  const currentUrl = `${pathname}?${params.toString()}`;
  const chooseRoomHref = `/properties/${hotel.slug}?${searchQuery(search)}#rooms`;
  const otherHotelsHref = `/properties?${searchQuery({ ...search, q: "" })}`;

  /** The quote is priced on the server for the dates in the URL, so a date change reloads the page with the new dates. */
  function changeDates(next: { checkIn: string; checkOut: string }) {
    const query = searchQuery({ ...search, stay: { ...next, nights: 0 } }, { hotel: hotel.slug, roomTypeId: offer.id });
    startTransition(() => router.replace(`${pathname}?${query}`));
  }

  function sendToSignIn(details: PendingBooking) {
    savePendingBooking(details);
    router.push(`/login?next=${encodeURIComponent(currentUrl)}`);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    if (fullName.length < 2 || !email.includes("@")) {
      setError("Enter the guest's full name and a valid email address.");
      return;
    }
    setError(null);
    setUnavailable(null);

    const details: PendingBooking = {
      hotelSlug: hotel.slug, roomTypeId: offer.id, checkIn, checkOut,
      adults: search.adults, children: search.children, rooms: search.rooms,
      fullName, email, idempotencyKey, returnTo: currentUrl,
      roomIds, roomNumbers: selectedRooms.map((room) => room.roomNumber),
    };

    startTransition(async () => {
      // 1. Ask whether every requested room is still free, so the guest learns before signing in or paying.
      const check = await fetchJson<AvailabilityCheck>(
        `/api/backend/hotels/${encodeURIComponent(hotel.slug)}/availability?roomTypeId=${offer.id}&checkIn=${checkIn}&checkOut=${checkOut}&rooms=${search.rooms}&roomIds=${roomIds.join(",")}&guestName=${encodeURIComponent(fullName)}&guestEmail=${encodeURIComponent(email)}`,
      );
      if (check.kind === "network") {
        setError("Could not reach the server. Your details are kept; please try again.");
        return;
      }
      if (check.kind === "ok" && !check.data.available) {
        setUnavailable(
          check.data.unavailableRoomNumbers.length > 0
            ? describeTakenRooms(hotel.name, check.data.unavailableRoomNumbers, checkIn, checkOut)
            : describeShortfall(hotel.name, offer.name, check.data.availableRooms, search.rooms, checkIn, checkOut),
        );
        return;
      }
      if (check.kind === "error" && check.status !== 404) {
        setError(check.message);
        return;
      }

      // 2. Only a signed-in guest may book. The form is kept for when they come back.
      if (!isSignedIn) {
        sendToSignIn(details);
        return;
      }

      // 3. Book. The backend checks availability again inside a locked transaction before it writes anything.
      const result = await fetchJson<BookingDetail>("/api/backend/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomTypeId: offer.id, checkIn, checkOut, adults: search.adults, children: search.children, rooms: search.rooms, guestName: fullName, guestEmail: email, idempotencyKey, roomIds }),
      });
      if (result.kind === "network") {
        setError("Could not reach the server. Your details are kept; please try again.");
        return;
      }
      if (result.kind === "error") {
        if (result.status === 401) {
          // The session ended while the form was open.
          sendToSignIn(details);
          return;
        }
        if (result.code === "ROOM_UNAVAILABLE") {
          setUnavailable(result.message);
          return;
        }
        setError(result.message);
        return;
      }
      clearPendingBooking();
      toast(`Booking ${result.data.reference} confirmed`, "positive");
      router.push(`/confirmation?ref=${encodeURIComponent(result.data.reference)}`);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <section className="rounded-xl border border-line bg-surface p-6">
        <h2 className="text-xl font-bold tracking-tight">Guest Information</h2>
        {!isSignedIn && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-gold-soft px-3 py-2 text-xs text-gold-ink">
            <UserRound aria-hidden className="size-3.5" />
            You&apos;ll be asked to sign in before the booking is confirmed. Everything you enter here is kept.
          </p>
        )}
        <div className="mt-5 space-y-5">
          <FormError message={error} />
          {unavailable && <AvailabilityAlert message={unavailable} chooseRoomHref={chooseRoomHref} otherHotelsHref={otherHotelsHref} />}
          <div className="grid gap-5 sm:grid-cols-2">
            <label className={LABEL_CLASSES}>
              Full Name
              <RequiredMark />
              <input name="fullName" required minLength={2} defaultValue={pending?.fullName ?? defaultName} autoComplete="name" placeholder="e.g. Aarav Sharma" className={INPUT_CLASSES} />
            </label>
            <label className={LABEL_CLASSES}>
              Email Address
              <RequiredMark />
              <input name="email" type="email" required defaultValue={pending?.email ?? defaultEmail} autoComplete="email" placeholder="aarav@example.com" className={INPUT_CLASSES} />
            </label>
          </div>
          <DateRangePicker value={{ checkIn, checkOut }} onChange={changeDates} minDate={today} required />
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-6">
        <p className="text-xs text-muted">
          Availability is checked when you click Complete Booking and again inside the database transaction that writes the
          booking, so two guests can never hold the same room for the same nights.
        </p>
        <button
          type="submit"
          disabled={isPending || unavailable !== null}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy py-3.5 text-sm font-semibold text-white hover:bg-navy-soft disabled:opacity-60"
        >
          <Lock aria-hidden className="size-4 text-gold" />
          {isPending ? "Checking availability…" : `Complete Booking • ${formatMoney(total, hotel.currency)}`}
        </button>
      </section>
    </form>
  );
}

function describeTakenRooms(hotelName: string, roomNumbers: string[], checkIn: string, checkOut: string): string {
  const list = roomNumbers.join(", ");
  return `Room ${list} at ${hotelName} ${roomNumbers.length === 1 ? "was" : "were"} just booked by another guest for ${checkIn} to ${checkOut}. Please pick a different room.`;
}

function describeShortfall(hotelName: string, roomName: string, available: number, requested: number, checkIn: string, checkOut: string): string {
  const left = available === 0 ? "no" : `only ${available}`;
  const noun = available === 1 ? "room" : "rooms";
  return `${hotelName} has ${left} ${roomName} ${noun} left for ${checkIn} to ${checkOut}, but ${requested} ${requested === 1 ? "was" : "were"} requested.`;
}

type FetchResult<T> = { kind: "ok"; data: T } | { kind: "error"; status: number; code?: string; message: string } | { kind: "network" };

async function fetchJson<T>(input: string, init?: RequestInit): Promise<FetchResult<T>> {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch {
    return { kind: "network" };
  }
  const body = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (response.ok && body?.data !== undefined) return { kind: "ok", data: body.data };
  return { kind: "error", status: response.status, code: body?.error?.code, message: body?.error?.message ?? "Something went wrong. Please try again." };
}
