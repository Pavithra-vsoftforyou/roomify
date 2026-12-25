"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brand } from "@/components/layout/Brand";
import { siteConfig } from "@/config/site";

/** Dark footer for guest pages. Hidden under /admin, which has its own shell. */
export function Footer() {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;

  return (
    <footer className="bg-navy-deep text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 py-8 text-xs text-white/60 sm:px-6 md:flex-row md:justify-between lg:px-8">
        <Brand size="sm" />
        <p>© 2026 {siteConfig.company}. All rights reserved.</p>
        <ul className="flex items-center gap-5">
          <li>
            <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
          </li>
          <li>
            <Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
