import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Admin Portal sign in" };

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-navy-deep px-4 py-10">
      <Suspense fallback={<div aria-hidden className="h-[28rem] w-full max-w-md rounded-2xl bg-surface/10" />}>
        <LoginGate />
      </Suspense>
    </main>
  );
}

/** Staff who are already signed in go straight to the dashboard. */
async function LoginGate() {
  const session = await getSession();
  if (session && session.role !== "CUSTOMER") redirect("/admin");
  return <AdminLoginForm />;
}
