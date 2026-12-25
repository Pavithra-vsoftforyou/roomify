import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = { title: "Create your account" };

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <AuthCard
      title="Create your account"
      subtitle="Manage bookings and unlock exclusive member rates."
      footer={
        <>
          Already have an account?{" "}
          <Suspense fallback={<Link href="/login" className="font-semibold text-gold-ink hover:underline">Sign In</Link>}>
            <SignInLink searchParams={searchParams} />
          </Suspense>
        </>
      }
    >
      <Suspense fallback={<Skeleton className="mt-8 h-72 w-full" />}>
        <RegisterWithParams searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

/** Keeps the return address, so a guest who was mid-booking still gets back to checkout. */
async function SignInLink({ searchParams }: Pick<PageProps<"/register">, "searchParams">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  return (
    <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-gold-ink hover:underline">
      Sign In
    </Link>
  );
}

async function RegisterWithParams({ searchParams }: Pick<PageProps<"/register">, "searchParams">) {
  const params = await searchParams;
  return <RegisterForm next={typeof params.next === "string" ? params.next : undefined} />;
}
