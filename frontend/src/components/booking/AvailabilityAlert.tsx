import { AlertTriangle } from "lucide-react";
import Link from "next/link";

interface AvailabilityAlertProps {
  message: string;
  /** The property page, so the guest can pick another room type. */
  chooseRoomHref: string;
  /** The hotels list for the same dates, so the guest can pick another hotel. */
  otherHotelsHref: string;
}

/** Shown when the rooms the guest wants are no longer free. Names the problem and offers a way on. */
export function AvailabilityAlert({ message, chooseRoomHref, otherHotelsHref }: AvailabilityAlertProps) {
  return (
    <div role="alert" className="rounded-xl border border-negative/30 bg-negative-soft p-4 text-sm">
      <p className="flex items-start gap-2 font-semibold text-negative">
        <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
        Room no longer available
      </p>
      <p className="mt-1.5 text-ink">{message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={chooseRoomHref} className="rounded-lg bg-navy px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-soft">
          Choose another room
        </Link>
        <Link href={otherHotelsHref} className="rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold hover:bg-canvas">
          See other hotels
        </Link>
      </div>
    </div>
  );
}
