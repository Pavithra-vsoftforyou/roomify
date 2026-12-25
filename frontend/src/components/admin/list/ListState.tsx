import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ApiErrorNotice } from "@/components/ui/ApiErrorNotice";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ApiFailure } from "@/lib/api";

export function ListError({ title, failure }: { title: string; failure: ApiFailure }) {
  return (
    <Card>
      <ApiErrorNotice title={title} code={failure.code} />
    </Card>
  );
}

/** Shown inside the table card when a filtered list has no rows. */
export function EmptyRows({ icon, title, children, colSpan }: { icon: LucideIcon; title: string; children: ReactNode; colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <Notice icon={icon} title={title}>{children}</Notice>
      </td>
    </tr>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-3 rounded-xl border border-line bg-surface p-5">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-9 w-full" />
      ))}
    </div>
  );
}
