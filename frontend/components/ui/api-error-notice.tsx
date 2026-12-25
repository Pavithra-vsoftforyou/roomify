import { CloudOff } from "lucide-react";
import { Notice } from "@/components/ui/notice";
import { RefreshButton } from "@/components/ui/refresh-button";
import type { ApiErrorCode } from "@/lib/api-client";

const MESSAGES: Record<ApiErrorCode, string> = {
  UNREACHABLE: "The backend isn't responding. Check that it is running, then try again.",
  DATABASE_UNAVAILABLE:
    "The backend can't use the database. Check that PostgreSQL is running and the migrations have been applied, then try again.",
  REQUEST_FAILED: "The backend returned an error. Its terminal output has the details.",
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
