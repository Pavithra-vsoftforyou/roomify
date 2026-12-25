import { useMemo, useSyncExternalStore } from "react";
import type { Party } from "@/lib/search";

/** What the guest had typed when they were sent to sign in. Lives in sessionStorage until the booking completes. */
export interface PendingBooking extends Party {
  hotelSlug: string;
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  fullName: string;
  email: string;
  idempotencyKey: string;
  /** The rooms picked by number. */
  roomIds: string[];
  roomNumbers: string[];
  /** The Guest Details page to come back to after signing in. */
  returnTo: string;
}

const STORAGE_KEY = "roomify.pendingBooking";

export function makeIdempotencyKey(): string {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "") : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `web_${random.slice(0, 24)}`;
}

export function savePendingBooking(pending: PendingBooking): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
  } catch {
    // Storage may be unavailable; the guest just retypes their details.
  }
}

export function clearPendingBooking(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

function readRaw(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function parse(raw: string | null): PendingBooking | null {
  try {
    return raw ? (JSON.parse(raw) as PendingBooking) : null;
  } catch {
    return null;
  }
}

/** Reads the saved booking once, outside React, for example right after signing in. */
export function readPendingBooking(): PendingBooking | null {
  return parse(readRaw());
}

/** The saved details for this room type, if any. Null on the server and until the page hydrates. */
export function usePendingBooking(roomTypeId: string): PendingBooking | null {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const pending = useMemo(() => parse(raw), [raw]);
  return pending?.roomTypeId === roomTypeId ? pending : null;
}
