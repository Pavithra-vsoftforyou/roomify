"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { navigationItems } from "@/config/navigation";

const ITEM_CLASSES = "flex min-h-11 items-center gap-3 rounded-lg px-4 text-sm font-medium";

/** Console navigation. Fills the dark sidebar and the mobile drawer. */
export function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function logout() {
    startTransition(async () => {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
      onNavigate?.();
      router.push("/admin/login");
      router.refresh();
    });
  }

  return (
    <div className="flex h-full flex-col">
      <nav aria-label="Console">
        <ul className="space-y-1">
          {navigationItems.map(({ label, icon: Icon, href }) => {
            const isActive = href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={label}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={`${ITEM_CLASSES} ${isActive ? "bg-gold text-navy-deep" : "text-white/80 hover:bg-white/5 hover:text-white"}`}
                >
                  <Icon aria-hidden className="size-4.5" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto border-t border-white/10 pt-5">
        <button
          type="button"
          onClick={logout}
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm text-white/60 hover:bg-white/5 hover:text-white disabled:opacity-60"
        >
          <LogOut aria-hidden className="size-4" />
          {isPending ? "Signing out…" : "Logout"}
        </button>
      </div>
    </div>
  );
}
