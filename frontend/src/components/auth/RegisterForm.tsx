"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { AUTH_INPUT_CLASSES, AUTH_LABEL_CLASSES, FormError, safeNextPath } from "@/components/auth/AuthCard";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { RequiredMark } from "@/components/ui/RequiredMark";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD_LENGTH = 8;

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
}

function validate(fullName: string, email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (fullName.length < 2) errors.fullName = "Enter your full name.";
  if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address, such as you@example.com.";
  if (password.length < MIN_PASSWORD_LENGTH) errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  return errors;
}

/** Creates the account through the backend, then sends the guest to Sign In with their email filled in. */
export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim().replace(/\s+/g, " ");
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");

    const errors = validate(fullName, email, password);
    setFieldErrors(errors);
    setError(null);
    if (Object.keys(errors).length > 0) return;

    const [firstName, ...rest] = fullName.split(" ");
    startTransition(async () => {
      let response: Response;
      try {
        response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ firstName, lastName: rest.join(" "), email, password }),
        });
      } catch {
        setError("Could not reach the server. Please try again.");
        return;
      }
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
        if (response.status === 409) {
          setFieldErrors({ email: "An account with this email already exists. Sign in instead." });
        } else {
          setError(body?.error?.message ?? "Registration failed. Please try again.");
        }
        return;
      }
      const query = new URLSearchParams({ registered: "1", email });
      if (next) query.set("next", safeNextPath(next));
      router.push(`/login?${query}`);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 space-y-5 text-left">
      <FormError message={error} />
      <Field label="Full Name" error={fieldErrors.fullName}>
        <input name="fullName" required placeholder="Aarav Sharma" autoComplete="name" aria-invalid={Boolean(fieldErrors.fullName)} className={AUTH_INPUT_CLASSES} />
      </Field>
      <Field label="Email Address" error={fieldErrors.email}>
        <input name="email" type="email" required placeholder="you@example.com" autoComplete="email" aria-invalid={Boolean(fieldErrors.email)} className={AUTH_INPUT_CLASSES} />
      </Field>
      <Field label="Password" error={fieldErrors.password} hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
        <PasswordInput name="password" required minLength={MIN_PASSWORD_LENGTH} placeholder="••••••••" autoComplete="new-password" aria-invalid={Boolean(fieldErrors.password)} className={AUTH_INPUT_CLASSES} />
      </Field>
      <button type="submit" disabled={isPending} className="w-full rounded-lg bg-navy py-3.5 text-sm font-semibold text-white hover:bg-navy-soft disabled:opacity-60">
        {isPending ? "Creating account…" : "Create Account"}
      </button>
    </form>
  );
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className={AUTH_LABEL_CLASSES}>
      {label}
      <RequiredMark />
      {children}
      {error ? <span className="mt-1.5 block text-xs text-negative">{error}</span> : hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
