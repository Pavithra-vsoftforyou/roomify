import { CloudOff } from "lucide-react";
import { Notice } from "@/components/ui/Notice";
import { RefreshButton } from "@/components/ui/RefreshButton";
import type { ApiErrorCode } from "@/lib/api";

const MESSAGES: Record<ApiErrorCode, string> = {
  UNREACHABLE: "The backend isn't responding. Check that it is running, then try again.",
  DATABASE_UNAVAILABLE:
    "The backend can't use the database. Check that PostgreSQL is running and the migrations have been applied, then try again.",
  REQUEST_FAILED: "The backend returned an error. Its terminal output has the details.",
  INVALID_REQUEST: "The backend rejected the request. Check the values in the address bar and try again.",
  UNAUTHENTICATED: "Your session has ended. Sign in again to continue.",
  NOT_FOUND: "The backend has no record of that.",
  CONFLICT: "The backend refused the request because it clashes with something that already exists.",
};

export function ApiErrorNotice({ title, code }: { title: string; code: ApiErrorCode }) {
  return (
    <div role="alert">
      <Notice icon={CloudOff} title={title} action={<RefreshButton />}>
        {MESSAGES[code]}
      </Notice>
    </div>
  );
}
