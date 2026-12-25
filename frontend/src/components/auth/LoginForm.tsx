"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { AUTH_INPUT_CLASSES, AUTH_LABEL_CLASSES, FormError, safeNextPath } from "@/components/auth/AuthCard";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { RequiredMark } from "@/components/ui/RequiredMark";
import { useToast } from "@/components/ui/Toast";
import { readPendingBooking } from "@/lib/pendingBooking";

interface LoginFormProps {
  /** Where to go after signing in, such as the checkout page that sent the guest here. */
  next?: string;
  /** Filled in after registration. */
  defaultEmail?: string;
  justRegistered?: boolean;
}

/** Posts to the frontend's own /api/auth/login, which checks the backend and sets the session cookie. */
export function LoginForm({ next, defaultEmail = "", justRegistered = false }: LoginFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!email || !password) {
      setError("Enter your email address and password.");
      return;
    }
    setError(null);
    startTransition(async () => {
      let response: Response;
      try {
        response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
      } catch {
        setError("Could not reach the server. Please try again.");
        return;
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(response.status === 401 ? "Email or password is incorrect." : (body?.error?.message ?? "Sign in failed. Please try again."));
        return;
      }
      toast("Signed in", "positive");
      // Back to where the guest came from. With no return address, a booking they had started wins over the home page.
      const pending = readPendingBooking();
      const destination = next ? safeNextPath(next) : pending ? safeNextPath(pending.returnTo) : "/";
      router.push(destination);
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 space-y-5 text-left">
      {justRegistered && (
        <p role="status" className="rounded-lg border border-positive/30 bg-positive-soft px-4 py-3 text-sm text-positive">
          Your account is ready. Sign in to continue.
        </p>
      )}
      <FormError message={error} />
      <label className={AUTH_LABEL_CLASSES}>
        Email Address
        <RequiredMark />
        <input name="email" type="email" required defaultValue={defaultEmail} placeholder="you@example.com" autoComplete="email" className={AUTH_INPUT_CLASSES} />
      </label>
      <label className={AUTH_LABEL_CLASSES}>
        Password
        <RequiredMark />
        <PasswordInput name="password" required placeholder="••••••••" autoComplete="current-password" className={AUTH_INPUT_CLASSES} />
      </label>
      <button type="submit" disabled={isPending} className="w-full rounded-lg bg-navy py-3.5 text-sm font-semibold text-white hover:bg-navy-soft disabled:opacity-60">
        {isPending ? "Signing in…" : "Sign In"}
      </button>
    </form>
  );
}
