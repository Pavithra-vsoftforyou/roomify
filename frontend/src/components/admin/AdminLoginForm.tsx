"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { FormError } from "@/components/auth/AuthCard";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { RequiredMark } from "@/components/ui/RequiredMark";
import { siteConfig } from "@/config/site";
import type { ApiErrorBody } from "@/types/api";

const LABEL_CLASSES = "block text-sm font-semibold";
const INPUT_CLASSES = "mt-2 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-muted/70 focus:border-gold aria-invalid:border-negative";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Signs in through the console's own route, which only keeps ADMIN and STAFF sessions. */
export function AdminLoginForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    const next: typeof fieldErrors = {};
    if (!trimmed) next.email = "Enter your email address";
    else if (!EMAIL_PATTERN.test(trimmed)) next.email = "Enter a valid email address";
    if (!password) next.password = "Enter your password";
    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;

    setError(null);
    startTransition(async () => {
      let response: Response;
      try {
        response = await fetch("/api/auth/admin-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: trimmed, password }),
        });
      } catch {
        setError("The server isn't responding. Please try again.");
        return;
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
        setError(body?.error?.message ?? "Sign in failed. Please try again.");
        return;
      }
      router.push("/admin");
      router.refresh();
    });
  }

  return (
    <div className="w-full max-w-md rounded-2xl bg-surface p-8 text-center shadow-2xl sm:p-10">
      <span className="mx-auto grid size-16 place-items-center rounded-xl bg-navy">
        <Image src="/brand/roomify-mark.png" alt="" width={28} height={35} priority className="h-8 w-auto" />
      </span>
      <h1 className="mt-6 text-2xl font-bold tracking-tight">{siteConfig.name} Admin Portal</h1>
      <p className="mt-1 text-sm text-muted">Sign in to manage hotels, inventory, and revenue.</p>
      <form onSubmit={submit} noValidate className="mt-8 space-y-5 text-left">
        <label className={LABEL_CLASSES}>
          Admin Email
          <RequiredMark />
          <input
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            aria-invalid={fieldErrors.email ? true : undefined}
            className={INPUT_CLASSES}
          />
          {fieldErrors.email && <span className="mt-1.5 block text-xs font-normal text-negative">{fieldErrors.email}</span>}
        </label>
        <label className={LABEL_CLASSES}>
          Password
          <RequiredMark />
          <PasswordInput
            name="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            aria-invalid={fieldErrors.password ? true : undefined}
            className={INPUT_CLASSES}
          />
          {fieldErrors.password && <span className="mt-1.5 block text-xs font-normal text-negative">{fieldErrors.password}</span>}
        </label>
        <FormError message={error} />
        <button type="submit" disabled={isPending} className="w-full rounded-lg bg-navy py-3.5 text-sm font-semibold text-white hover:bg-navy-soft disabled:opacity-60">
          {isPending ? "Signing in…" : "Sign In"}
        </button>
      </form>
    </div>
  );
}
