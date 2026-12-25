"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Brand } from "@/components/layout/Brand";
import { UserMenu, type MenuUser } from "@/components/layout/UserMenu";
import { publicNavigationItems } from "@/config/navigation";

interface NavbarProps {
  /** The signed-in guest, or null. Read from the session cookie on the server. */
  user: MenuUser | null;
}

/** Dark top bar for guests. The Admin Portal has its own shell, so it is hidden under /admin. */
export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;

  // Signing in from the Guest Details page brings the guest straight back to it.
  const query = searchParams.toString();
  const returnTo = pathname === "/checkout" ? `?next=${encodeURIComponent(query ? `${pathname}?${query}` : pathname)}` : "";

  const links = publicNavigationItems.map(({ label, href }) => {
    const isActive = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={isActive ? "page" : undefined}
          onClick={() => setMenuOpen(false)}
          className={`block py-2 text-sm font-medium md:py-0 ${isActive ? "text-gold" : "text-white/85 hover:text-white"}`}
        >
          {label}
        </Link>
      </li>
    );
  });

  const account = user ? (
    <UserMenu user={user} onNavigate={() => setMenuOpen(false)} />
  ) : (
    <>
      <Link href={`/login${returnTo}`} onClick={() => setMenuOpen(false)} className="text-sm font-medium text-white/85 hover:text-white">
        Sign In
      </Link>
      <Link href={`/register${returnTo}`} onClick={() => setMenuOpen(false)} className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy-deep hover:bg-gold/90">
        Register
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-20 bg-navy-deep text-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Home" className="shrink-0">
          <Brand />
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-6">{links}</ul>
        </nav>

        <div className="hidden shrink-0 items-center gap-4 md:flex">{account}</div>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-10 place-items-center rounded-lg hover:bg-white/10 md:hidden"
        >
          {menuOpen ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
        </button>
      </div>

      {menuOpen && (
        <nav id="mobile-menu" aria-label="Main" className="border-t border-white/10 px-4 pb-4 sm:px-6 md:hidden">
          <ul className="py-2">{links}</ul>
          <div className="flex items-center gap-4 border-t border-white/10 pt-4">{account}</div>
        </nav>
      )}
    </header>
  );
}
