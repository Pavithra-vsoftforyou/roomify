"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

export interface MenuUser {
  name: string;
  email: string;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

/** Gold circle with the guest's initials. */
export function Avatar({ name, className = "size-8 text-xs" }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-gold font-bold text-navy-deep ${className}`}>
      {initialsOf(name)}
    </span>
  );
}

/** Avatar and name in the header. Clicking opens a card with the account details and Logout. */
export function UserMenu({ user, onNavigate }: { user: MenuUser; onNavigate?: () => void }) {
  const id = useId();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [isSigningOut, startSignOut] = useTransition();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function signOut() {
    startSignOut(async () => {
      // Clears the HttpOnly session cookie; the backend token is never exposed to scripts.
      await fetch("/api/auth/logout", { method: "POST" });
      setOpen(false);
      onNavigate?.();
      router.push("/");
      router.refresh();
    });
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={() => setOpen((shown) => !shown)}
        className="inline-flex items-center gap-2 rounded-full py-1 pr-2 pl-1 text-sm font-medium text-white hover:bg-white/10"
      >
        <Avatar name={user.name} />
        <span className="max-w-32 truncate">{user.name.split(" ")[0]}</span>
        <ChevronDown aria-hidden className={`size-4 text-white/70 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          id={`${id}-menu`}
          role="dialog"
          aria-label="Your account"
          className="absolute right-0 z-40 mt-2 w-72 rounded-2xl border border-line bg-surface p-5 text-ink shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <Avatar name={user.name} className="size-12 text-base" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            disabled={isSigningOut}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-line py-2.5 text-sm font-semibold hover:bg-canvas disabled:opacity-60"
          >
            <LogOut aria-hidden className="size-4 text-gold-ink" />
            {isSigningOut ? "Logging out…" : "Logout"}
          </button>
        </div>
      )}
    </div>
  );
}
