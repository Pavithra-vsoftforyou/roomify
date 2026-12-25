import Image from "next/image";
import type { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export const AUTH_LABEL_CLASSES = "block text-sm font-medium";
export const AUTH_INPUT_CLASSES =
  "mt-2 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-muted/70 focus:border-gold aria-invalid:border-negative";

/** The white card shared by Sign In and Register. */
export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
        <span className="mx-auto grid size-14 place-items-center rounded-xl bg-navy">
          <Image src="/brand/roomify-mark.png" alt="" width={24} height={30} className="h-7 w-auto" />
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
        {children}
        <p className="mt-6 text-sm text-muted">{footer}</p>
      </div>
    </main>
  );
}

/** Inline error under a form, announced to screen readers. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-negative/30 bg-negative-soft px-4 py-3 text-sm text-negative">
      {message}
    </p>
  );
}

/** Only same-site paths may be used as a return address after signing in. */
export function safeNextPath(next: string | undefined, fallback = "/"): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
