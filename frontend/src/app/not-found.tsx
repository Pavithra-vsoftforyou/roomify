import { SearchX } from "lucide-react";
import Link from "next/link";
import { Notice } from "@/components/ui/Notice";

export default function NotFound() {
  return (
    <Notice
      icon={SearchX}
      title="Page not found"
      action={
        <Link href="/" className="font-medium text-accent-ink underline underline-offset-4">
          Go to the home page
        </Link>
      }
    >
      The address may be wrong, or the page may not exist yet.
    </Notice>
  );
}
