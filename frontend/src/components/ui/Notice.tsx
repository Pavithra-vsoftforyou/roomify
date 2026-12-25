import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface NoticeProps {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

/** A centred message for empty and error states. */
export function Notice({ icon: Icon, title, children, action }: NoticeProps) {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center">
      <Icon aria-hidden className="size-6 text-muted" />
      <p className="mt-3 font-medium">{title}</p>
      <p className="mt-1 max-w-md text-sm text-muted">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
