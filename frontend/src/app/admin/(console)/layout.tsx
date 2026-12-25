import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Admin Portal", template: "%s | Admin Portal" } };

/** Every console page sits behind the session check, so nothing renders for a visitor who isn't staff. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div aria-hidden className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[17rem_1fr]"><div className="hidden bg-navy-deep lg:block" /></div>}>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}

async function AuthGate({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session || session.role === "CUSTOMER") redirect("/admin/login");
  return <AppShell user={{ name: session.name || session.email, email: session.email, role: session.role }}>{children}</AppShell>;
}
