import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Sign In" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthCard
      title={`Sign in to ${siteConfig.name}`}
      subtitle="Manage bookings and unlock exclusive member rates."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Suspense fallback={<Link href="/register" className="font-semibold text-gold-ink hover:underline">Register</Link>}>
            <RegisterLink searchParams={searchParams} />
          </Suspense>
        </>
      }
    >
      <Suspense fallback={<Skeleton className="mt-8 h-64 w-full" />}>
        <LoginWithParams searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

function readParam(params: Record<string, string | string[] | undefined>, key: string): string | undefined {
  return typeof params[key] === "string" ? params[key] : undefined;
}

async function LoginWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const defaultEmail = readParam(params, "email");
  const justRegistered = readParam(params, "registered") === "1";
  // Keyed on the params, so arriving from Register resets a form left over from an earlier attempt.
  return <LoginForm key={`${defaultEmail ?? ""}|${justRegistered}`} next={readParam(params, "next")} defaultEmail={defaultEmail} justRegistered={justRegistered} />;
}

/** Keeps the return address, so a guest who registers mid-booking still lands back on checkout. */
async function RegisterLink({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const next = readParam(await searchParams, "next");
  return (
    <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-semibold text-gold-ink hover:underline">
      Register
    </Link>
  );
}
