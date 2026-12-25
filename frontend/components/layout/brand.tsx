import { BedDouble } from "lucide-react";
import { siteConfig } from "@/config/site";

export function Brand() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-accent text-on-accent">
        <BedDouble aria-hidden className="size-4.5" />
      </span>
      {siteConfig.name}
    </span>
  );
}
