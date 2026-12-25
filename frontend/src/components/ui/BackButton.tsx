"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

interface BackButtonProps {
  label: string;
  /** Where to go when there is no previous page, such as after opening a link directly. */
  fallbackHref: string;
  className?: string;
}

/** Goes back one page, like the browser's own button, with a fallback for direct visits. */
export function BackButton({ label, fallbackHref, className = "" }: BackButtonProps) {
  const router = useRouter();

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push(fallbackHref);
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className={`inline-flex items-center gap-2 rounded-full border border-line bg-surface py-2 pr-4 pl-3 text-sm font-medium text-ink shadow-sm hover:border-navy hover:bg-canvas ${className}`}
    >
      <span className="grid size-6 place-items-center rounded-full bg-navy text-gold">
        <ArrowLeft aria-hidden className="size-3.5" />
      </span>
      {label}
    </button>
  );
}
