import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { AdminRoom } from "@/types/admin";

export const ROOM_STATUS_LABELS: Record<AdminRoom["status"], string> = {
  ACTIVE: "Active",
  MAINTENANCE: "Maintenance",
  OUT_OF_SERVICE: "Out of service",
};

/** An active room is "Occupied" when a booking holds it tonight, otherwise "Available". */
export function RoomStatusBadge({ room }: { room: Pick<AdminRoom, "status" | "occupiedToday"> }) {
  const display: { label: string; tone: BadgeTone } =
    room.status === "MAINTENANCE" ? { label: "Maintenance", tone: "warning" }
    : room.status === "OUT_OF_SERVICE" ? { label: "Out of service", tone: "negative" }
    : room.occupiedToday ? { label: "Occupied", tone: "solid" }
    : { label: "Available", tone: "positive" };
  return <Badge tone={display.tone}>{display.label}</Badge>;
}
