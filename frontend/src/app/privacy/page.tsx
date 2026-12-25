import { Cookie, Database, Lock, Mail, ShieldCheck, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Privacy Policy" };

const LAST_UPDATED = "25 December 2026";

const SECTIONS = [
  {
    id: "collect",
    icon: Database,
    title: "Information we collect",
    body: [
      "When you create an account we store your name, email address and a protected version of your password. We never store the password itself.",
      "When you book we record the guest name, contact email, stay dates, number of adults and children, the room type and the price you agreed to.",
      "When you use the site we keep standard server logs, such as the pages requested and the time of the request, for security and troubleshooting.",
    ],
  },
  {
    id: "use",
    icon: UserCheck,
    title: "How we use it",
    body: [
      "To hold your reservation at the hotel, send your confirmation and show it under My Bookings.",
      "To sign you in, keep your session active and let you cancel or review your stays.",
      "To keep the service safe, for example by recording sign-ins and booking changes in an audit log that only our staff can read.",
    ],
  },
  {
    id: "share",
    icon: ShieldCheck,
    title: "Who we share it with",
    body: [
      `The hotel you book receives the guest name, contact details and stay dates it needs to welcome you. ${siteConfig.company} does not sell personal data.`,
      "We may disclose information when the law requires it, or to protect the rights and safety of guests, hotels and our team.",
    ],
  },
  {
    id: "cookies",
    icon: Cookie,
    title: "Cookies",
    body: [
      "We set one essential cookie to keep you signed in. It is marked HttpOnly so scripts on the page cannot read it, and it expires after seven days.",
      "We do not use advertising or tracking cookies.",
    ],
  },
  {
    id: "retention",
    icon: Lock,
    title: "Retention and security",
    body: [
      "Booking records are kept for as long as needed for accounting and dispute handling, then removed. Account details are kept until you ask us to delete your account.",
      "Data is stored in a database that enforces access controls, and passwords are hashed with a slow, salted algorithm.",
    ],
  },
  {
    id: "rights",
    icon: Mail,
    title: "Your rights and contact",
    body: [
      "You can ask for a copy of the personal data we hold, ask us to correct it, or ask us to delete your account. Write to privacy@roomify.example.com and we will reply within 30 days.",
      "This page is sample content for a demonstration site and is not legal advice.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main>
      <section className="bg-navy-deep px-4 py-14 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <span className="grid size-12 place-items-center rounded-xl bg-navy text-gold">
            <ShieldCheck aria-hidden className="size-6" />
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">Privacy Policy</h1>
          <p className="mt-3 max-w-2xl text-white/70">
            How {siteConfig.name} collects, uses and protects the information you share when you search for and book a stay.
          </p>
          <p className="mt-4 text-xs font-semibold tracking-[0.15em] text-gold uppercase">Last updated {LAST_UPDATED}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[14rem_1fr] lg:px-8">
        <nav aria-label="On this page" className="h-fit rounded-xl border border-line bg-surface p-4 lg:sticky lg:top-20">
          <p className="text-[0.65rem] font-bold tracking-[0.15em] text-muted uppercase">Contents</p>
          <ol className="mt-3 space-y-2 text-sm">
            {SECTIONS.map(({ id, title }, index) => (
              <li key={id}>
                <a href={`#${id}`} className="inline-flex gap-2 text-muted hover:text-ink">
                  <span className="font-mono text-xs text-gold-ink">{String(index + 1).padStart(2, "0")}</span>
                  {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-6">
          {SECTIONS.map(({ id, icon: Icon, title, body }) => (
            <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-xl border border-line bg-surface p-6">
              <h2 id={`${id}-title`} className="inline-flex items-center gap-3 text-lg font-semibold">
                <span className="grid size-9 place-items-center rounded-lg bg-gold-soft text-gold-ink">
                  <Icon aria-hidden className="size-4" />
                </span>
                {title}
              </h2>
              <div className="mt-4 space-y-3 text-sm text-muted">
                {body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
