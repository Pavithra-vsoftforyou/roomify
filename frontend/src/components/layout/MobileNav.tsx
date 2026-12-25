"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { Brand } from "@/components/layout/Brand";

const ICON_BUTTON_CLASSES = "grid size-11 place-items-center rounded-lg hover:bg-canvas";

/** A modal dialog, so the browser handles Escape, focus and making the page behind it inert. */
export function MobileNav() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  // The permanent sidebar takes over on wide screens, so an open drawer must not linger there.
  useEffect(() => {
    const wideScreen = window.matchMedia("(width >= 64rem)");
    const closeOnWideScreen = () => {
      if (wideScreen.matches) dialogRef.current?.close();
    };
    wideScreen.addEventListener("change", closeOnWideScreen);
    return () => wideScreen.removeEventListener("change", closeOnWideScreen);
  }, []);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        className={ICON_BUTTON_CLASSES}
        onClick={() => dialogRef.current?.showModal()}
      >
        <Menu aria-hidden className="size-5" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        className="drawer m-0 h-dvh max-h-none w-[min(18rem,80vw)] max-w-none bg-navy-deep text-white"
        onClick={(event) => {
          // The content fills the dialog, so a click on the dialog itself is on the backdrop.
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className="flex h-full flex-col overflow-y-auto p-4">
          <div className="mb-6 flex items-center justify-between">
            <Brand size="sm" />
            <button type="button" aria-label="Close menu" className="grid size-11 place-items-center rounded-lg hover:bg-white/10" onClick={close}>
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <AdminSidebar onNavigate={close} />
          </div>
        </div>
      </dialog>
    </div>
  );
}
