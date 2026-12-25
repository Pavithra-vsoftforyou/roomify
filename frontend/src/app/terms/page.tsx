import { CalendarCheck, CreditCard, Undo2 } from "lucide-react";
import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Terms & Conditions" };

const LAST_UPDATED = "25 December 2026";

const AT_A_GLANCE = [
  { icon: CalendarCheck, title: "Instant confirmation", text: "A booking is confirmed the moment you receive a reference, and a physical room is held for you." },
  { icon: CreditCard, title: "Pay at the hotel", text: "The total shown at checkout, taxes included, is settled with the hotel on arrival." },
  { icon: Undo2, title: "Free cancellation", text: "Cancel from My Bookings any time before check-in at no charge." },
];

const CLAUSES = [
  {
    title: "Acceptance of these terms",
    text: `By creating an account or making a reservation on ${siteConfig.name} you agree to these terms. If you book on behalf of other guests, you confirm that they accept them too.`,
  },
  {
    title: "Bookings and confirmation",
    text: "A reservation is made when you complete the Guest Details step while signed in. We assign a specific room of the type you chose and send a booking reference. The database refuses overlapping stays, so a confirmed room is yours for every night booked.",
  },
  {
    title: "Prices and payment",
    text: "Prices are per room per night in the hotel's currency and may differ on weekends and peak dates. The total shown at checkout includes taxes at the stated rate. Payment is collected by the hotel at check-in; no card is charged on this site.",
  },
  {
    title: "Cancellation and no-shows",
    text: "You may cancel a pending or confirmed booking from My Bookings until the day of check-in. A guest who does not arrive and has not cancelled may be recorded as a no-show, and the hotel may release the room.",
  },
  {
    title: "Check-in requirements",
    text: "Guests must present valid photo identification at check-in. The hotel may refuse a stay where the number of guests exceeds the capacity of the rooms booked.",
  },
  {
    title: "Guest conduct",
    text: "Guests are expected to respect hotel rules, other guests and staff. Damage to hotel property is charged to the booking guest at the hotel's discretion.",
  },
  {
    title: "Our responsibility",
    text: `${siteConfig.company} operates the booking platform. The hotel is responsible for the stay itself. To the extent the law allows, our liability is limited to the value of the booking concerned.`,
  },
  {
    title: "Changes to these terms",
    text: "We may update these terms from time to time. The date at the top of this page tells you when they last changed. Bookings made before a change keep the terms in force when they were made.",
  },
  {
    title: "Governing law and contact",
    text: "These terms are governed by the laws of India. Questions about them can be sent to support@roomify.example.com. This page is sample content for a demonstration site and is not legal advice.",
  },
];

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="border-b border-line pb-8">
        <p className="text-[0.65rem] font-bold tracking-[0.2em] text-gold-ink uppercase">Last updated {LAST_UPDATED}</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Terms &amp; Conditions</h1>
        <p className="mt-3 max-w-2xl text-muted">The agreement between you, {siteConfig.name} and the hotels you book through it. The short version first, then the full clauses.</p>
      </header>

      <ul className="mt-8 grid gap-4 sm:grid-cols-3">
        {AT_A_GLANCE.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-xl bg-navy-deep p-5 text-white">
            <Icon aria-hidden className="size-5 text-gold" />
            <h2 className="mt-4 text-sm font-semibold">{title}</h2>
            <p className="mt-2 text-xs text-white/70">{text}</p>
          </li>
        ))}
      </ul>

      <ol className="mt-12 space-y-8">
        {CLAUSES.map(({ title, text }, index) => (
          <li key={title} className="grid gap-4 sm:grid-cols-[4rem_1fr]">
            <span aria-hidden className="font-mono text-3xl font-bold text-gold">{String(index + 1).padStart(2, "0")}</span>
            <div>
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}
