"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigationItems } from "@/config/navigation";

const ITEM_CLASSES = "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium";

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main">
      <ul className="space-y-1">
        {navigationItems.map(({ label, icon: Icon, href }) => {
          if (!href) {
            return (
              <li key={label} className={`${ITEM_CLASSES} text-muted`}>
                <Icon aria-hidden className="size-4.5" />
                {label}
                <span className="ml-auto text-xs font-normal">Soon</span>
              </li>
            );
          }

          const isActive = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={label}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={`${ITEM_CLASSES} ${isActive ? "bg-accent-soft text-accent-ink" : "hover:bg-canvas"}`}
              >
                <Icon aria-hidden className="size-4.5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
