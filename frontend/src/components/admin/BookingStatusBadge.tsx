import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { BookingStatus } from "@/types/api";

const STATUS_DISPLAY: Record<BookingStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Pending", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "positive" },
  CHECKED_IN: { label: "Checked in", tone: "info" },
  CHECKED_OUT: { label: "Completed", tone: "solid" },
  CANCELLED: { label: "Cancelled", tone: "negative" },
  NO_SHOW: { label: "No-show", tone: "neutral" },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { label, tone } = STATUS_DISPLAY[status];
  return <Badge tone={tone}>{label}</Badge>;
}
