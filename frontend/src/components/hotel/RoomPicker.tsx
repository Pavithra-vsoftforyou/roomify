"use client";

import { Check, DoorOpen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { RoomSlot } from "@/types/api";

interface RoomPickerProps {
  rooms: RoomSlot[];
  /** How many rooms the guest must pick before they can continue. */
  roomsNeeded: number;
  /** The checkout link's query, without the chosen rooms. */
  checkoutQuery: URLSearchParams;
  roomTypeName: string;
}

const CHOOSE_CLASSES = "inline-flex items-center justify-center rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-white";

/**
 * Pick rooms by door number. Free rooms can be chosen, booked and out-of-service rooms cannot, and
 * Choose Room only works once exactly the needed number of rooms is selected.
 */
export function RoomPicker({ rooms, roomsNeeded, checkoutQuery, roomTypeName }: RoomPickerProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const complete = selected.length === roomsNeeded;
  const chosen = rooms.filter((room) => selected.includes(room.id));

  function toggle(room: RoomSlot) {
    setSelected((current) => {
      if (current.includes(room.id)) return current.filter((id) => id !== room.id);
      // At the limit, the newest choice replaces the oldest, so one-room stays switch with a single tap.
      return current.length >= roomsNeeded ? [...current.slice(1), room.id] : [...current, room.id];
    });
  }

  const query = new URLSearchParams(checkoutQuery);
  query.set("roomIds", chosen.map((room) => room.id).join(","));
  query.set("roomNumbers", chosen.map((room) => room.roomNumber).join(","));

  return (
    <div className="mt-4 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.65rem] font-bold tracking-[0.15em] text-muted uppercase">
          Pick {roomsNeeded === 1 ? "your room" : `${roomsNeeded} rooms`}
        </p>
        <p className="text-xs text-muted" aria-live="polite">
          {selected.length === 0 ? `${rooms.filter((room) => room.status === "available").length} available` : `${selected.length} of ${roomsNeeded} selected`}
        </p>
      </div>
      <ul className="mt-2 flex flex-wrap gap-2" aria-label={`${roomTypeName} rooms`}>
        {rooms.map((room) => {
          const isSelected = selected.includes(room.id);
          const disabled = room.status !== "available";
          const title = room.status === "booked" ? `Room ${room.roomNumber} is already booked for these dates` : room.status === "unavailable" ? `Room ${room.roomNumber} is out of service` : `Room ${room.roomNumber}${room.floor !== null ? `, floor ${room.floor}` : ""}`;
          return (
            <li key={room.id}>
              <button
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                title={title}
                onClick={() => toggle(room)}
                className={`relative min-w-16 rounded-lg border px-3 py-2 text-center font-mono text-sm font-semibold transition-colors ${
                  isSelected
                    ? "border-navy bg-navy text-gold shadow-md ring-2 ring-gold/60"
                    : disabled
                      ? "cursor-not-allowed border-line bg-canvas text-muted/60 line-through"
                      : "border-positive/40 bg-positive-soft text-positive hover:border-positive hover:bg-positive/15"
                }`}
              >
                {room.roomNumber}
                {isSelected && <Check aria-hidden className="absolute -top-1.5 -right-1.5 size-4 rounded-full bg-gold p-0.5 text-navy-deep" />}
                <span className="block font-sans text-[0.6rem] font-normal normal-case">
                  {room.status === "available" ? (isSelected ? "Selected" : "Available") : room.status === "booked" ? "Booked" : "Unavailable"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-1.5 text-xs text-muted">
          <DoorOpen aria-hidden className="size-3.5 text-gold-ink" />
          {complete ? `Room ${chosen.map((room) => room.roomNumber).join(", ")} selected` : roomsNeeded === 1 ? "Select a room number to continue" : `Select ${roomsNeeded - selected.length} more ${roomsNeeded - selected.length === 1 ? "room" : "rooms"} to continue`}
        </p>
        {complete ? (
          <Link href={`/checkout?${query}`} className={`${CHOOSE_CLASSES} hover:bg-navy-soft`}>
            Choose Room
          </Link>
        ) : (
          <button type="button" disabled aria-disabled className={`${CHOOSE_CLASSES} cursor-not-allowed opacity-40`}>
            Choose Room
          </button>
        )}
      </div>
    </div>
  );
}
