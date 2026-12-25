import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { MyStaysList } from "@/components/booking/MyStaysList";
import { ApiErrorNotice } from "@/components/ui/ApiErrorNotice";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api";
import { getSession } from "@/lib/session";
import type { BookingDetail } from "@/types/api";

export const metadata: Metadata = { title: "My Bookings" };

export default function MyBookingsPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight">My Bookings</h1>
      <p className="mt-2 text-muted">View your upcoming reservations, past stays, and manage cancellations.</p>
      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-72 w-full" />}>
          <MyBookings />
        </Suspense>
      </div>
    </main>
  );
}

/** Only the signed-in guest's own bookings. The API scopes the query to their account. */
async function MyBookings() {
  await connection();
  const session = await getSession();
  if (!session) redirect("/login?next=%2Fmy-stays");

  const result = await apiGet<BookingDetail[]>("/bookings", session.token);
  if (!result.ok && result.code === "UNAUTHENTICATED") redirect("/login?next=%2Fmy-stays");
  if (!result.ok) {
    return (
      <div className="rounded-xl border border-line bg-surface">
        <ApiErrorNotice title="Your bookings couldn't be loaded" code={result.code} />
      </div>
    );
  }
  return <MyStaysList initialBookings={result.data} />;
}
