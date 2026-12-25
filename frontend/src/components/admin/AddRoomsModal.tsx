"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { ChipInput } from "@/components/admin/ChipInput";
import { ROOM_STATUS_LABELS } from "@/components/admin/RoomStatusBadge";
import { FormError } from "@/components/auth/AuthCard";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { RequiredMark } from "@/components/ui/RequiredMark";
import { useToast } from "@/components/ui/Toast";
import { adminFetch, adminMutate } from "@/lib/adminApi";
import { formatMoney } from "@/lib/format";
import type { RoomStatus, RoomTypeOption } from "@/types/admin";

const LABEL_CLASSES = "block text-sm font-semibold";
const INPUT_CLASSES = "mt-2 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-gold";

interface AddRoomsModalProps {
  open: boolean;
  onClose: () => void;
  hotels: { value: string; label: string }[];
}

/** Adds one or many rooms of one type in a single submission. */
export function AddRoomsModal({ open, onClose, hotels }: AddRoomsModalProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [hotelId, setHotelId] = useState(hotels[0]?.value ?? "");
  const [roomTypes, setRoomTypes] = useState<RoomTypeOption[]>([]);
  const [roomTypeId, setRoomTypeId] = useState("");
  const [status, setStatus] = useState<RoomStatus>("ACTIVE");
  const [roomNumbers, setRoomNumbers] = useState<string[]>([]);
  const [facilities, setFacilities] = useState<string[]>([]);
  const [knownFacilities, setKnownFacilities] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    adminFetch<string[]>("/facilities").then((list) => {
      if (!cancelled && list) setKnownFacilities(list);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!hotelId) return;
    let cancelled = false;
    adminFetch<RoomTypeOption[]>(`/room-types?hotelId=${hotelId}`).then((list) => {
      if (cancelled) return;
      setRoomTypes(list ?? []);
      setRoomTypeId(list?.[0]?.id ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, [hotelId]);

  const roomType = roomTypes.find((item) => item.id === roomTypeId);

  function reset() {
    setRoomNumbers([]);
    setFacilities([]);
    setStatus("ACTIVE");
    setError(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!roomTypeId) {
      setError("Choose a room type");
      return;
    }
    if (roomNumbers.length === 0) {
      setError("Add at least one room number");
      return;
    }
    const floorText = String(form.get("floor") ?? "").trim();
    const body = {
      hotelId,
      roomTypeId,
      roomNumbers,
      ...(floorText && { floor: Number(floorText) }),
      status,
      facilities,
    };
    setError(null);
    startTransition(async () => {
      const result = await adminMutate<{ created: number; roomNumbers: string[] }>("/rooms", "POST", body);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      toast(result.data.created === 1 ? `Room ${result.data.roomNumbers[0]} added` : `${result.data.created} rooms added`, "positive");
      reset();
      onClose();
      router.refresh();
    });
  }

  return (
    <Modal open={open} title="Add New Room" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className={LABEL_CLASSES}>
            <label htmlFor="add-room-hotel">Hotel<RequiredMark /></label>
            <Select id="add-room-hotel" value={hotelId} onChange={setHotelId} options={hotels} searchable={hotels.length > 8} size="lg" className="mt-2 font-normal" />
          </div>
          <div className={LABEL_CLASSES}>
            <label htmlFor="add-room-type">Room Type<RequiredMark /></label>
            <Select
              id="add-room-type"
              value={roomTypeId}
              onChange={setRoomTypeId}
              options={roomTypes.map((item) => ({ value: item.id, label: `${item.name} (${item.code})` }))}
              placeholder={roomTypes.length === 0 ? "No room types yet" : "Choose a room type"}
              disabled={roomTypes.length === 0}
              size="lg"
              className="mt-2 font-normal"
            />
            {roomType && (
              <span className="mt-1 block text-xs font-normal text-muted">
                Up to {roomType.maxGuests} guests{roomType.sizeSqFt ? ` • ${roomType.sizeSqFt} sq ft` : ""} • {formatMoney(roomType.basePrice, "USD")} / night
              </span>
            )}
          </div>
        </div>

        <div className={LABEL_CLASSES}>
          Room Numbers<RequiredMark />
          <ChipInput
            aria-label="Room numbers"
            values={roomNumbers}
            onChange={setRoomNumbers}
            splitOnComma
            placeholder="Type a room number and press Enter, e.g. 401"
          />
          <span className="mt-1 block text-xs font-normal text-muted">Add several to create them all at once. Paste “401, 402, 403” to add a list.</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={LABEL_CLASSES}>
            Floor
            <input name="floor" type="number" min={-5} max={200} placeholder="Optional" className={INPUT_CLASSES} />
          </label>
          <div className={LABEL_CLASSES}>
            <label htmlFor="add-room-status">Room Status</label>
            <Select
              id="add-room-status"
              value={status}
              onChange={(value) => setStatus(value as RoomStatus)}
              options={(Object.keys(ROOM_STATUS_LABELS) as RoomStatus[]).map((value) => ({ value, label: ROOM_STATUS_LABELS[value] }))}
              size="lg"
              className="mt-2 font-normal"
            />
          </div>
        </div>

        <div className={LABEL_CLASSES}>
          Facilities
          <ChipInput
            aria-label="Facilities"
            values={facilities}
            onChange={setFacilities}
            suggestions={knownFacilities}
            maxItems={20}
            placeholder="Type a facility and press Enter, e.g. Sea View"
          />
          <span className="mt-1 block text-xs font-normal text-muted">Existing facilities are suggested as you type. Applied to every room in this batch.</span>
        </div>

        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold hover:bg-canvas">Cancel</button>
          <button type="submit" disabled={isPending || roomTypes.length === 0} className="rounded-lg bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-soft disabled:opacity-60">
            {isPending ? "Adding…" : roomNumbers.length > 1 ? `Add ${roomNumbers.length} Rooms` : "Add Room"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
