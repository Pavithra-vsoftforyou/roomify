import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { BookingStatus } from "@/types/api";

const STATUS_DISPLAY: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Pending", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "info" },
  CHECKED_IN: { label: "Checked in", tone: "positive" },
  CHECKED_OUT: { label: "Checked out", tone: "neutral" },
  CANCELLED: { label: "Cancelled", tone: "negative" },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { label, tone } = STATUS_DISPLAY[status];
  return <Badge tone={tone}>{label}</Badge>;
}
