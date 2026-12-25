import type { ReactNode } from "react";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminTopbar, type ConsoleUser } from "@/components/layout/AdminTopbar";
import { Brand } from "@/components/layout/Brand";

export function AppShell({ user, children }: { user: ConsoleUser; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col bg-navy-deep p-4 text-white lg:flex">
        <div className="mb-6 flex items-center gap-2 border-b border-white/10 px-2 pt-1 pb-5">
          <Brand size="sm" />
          <span className="text-[0.6rem] text-white/50 uppercase">Admin</span>
        </div>
        <div className="min-h-0 flex-1">
          <AdminSidebar />
        </div>
      </aside>

      <div className="min-w-0">
        <AdminTopbar user={user} />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
