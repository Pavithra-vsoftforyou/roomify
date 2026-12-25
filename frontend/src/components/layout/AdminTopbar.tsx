import { connection } from "next/server";
import { Suspense } from "react";
import { MobileNav } from "@/components/layout/MobileNav";

export interface ConsoleUser {
  name: string;
  email: string;
  role: "ADMIN" | "STAFF";
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Console header: today's date and the signed-in staff member. */
export function AdminTopbar({ user }: { user: ConsoleUser }) {
  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2">
        <MobileNav />
        <Suspense fallback={<span aria-hidden className="h-4 w-36 rounded bg-line" />}>
          <Today />
        </Suspense>
      </div>
      <div className="flex items-center gap-3 text-sm">
        <span aria-hidden className="grid size-9 place-items-center rounded-full bg-navy text-[0.65rem] font-bold text-gold">{initialsOf(user.name) || "AD"}</span>
        <span className="hidden min-w-0 sm:block">
          <span className="block truncate font-medium">{user.name}</span>
          <span className="block text-xs text-muted">{user.role === "ADMIN" ? "Administrator" : "Staff"}</span>
        </span>
      </div>
    </header>
  );
}

async function Today() {
  await connection(); // The date is the visitor's today, never the build day.
  const label = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" }).format(new Date());
  return <p className="text-sm text-muted">{label}</p>;
}
