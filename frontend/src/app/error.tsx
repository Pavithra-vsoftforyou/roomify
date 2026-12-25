"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Notice icon={TriangleAlert} title="This page couldn't be shown" action={<Button onClick={() => retry()}>Try again</Button>}>
      Something went wrong while loading it.
    </Notice>
  );
}
