import Image from "next/image";
import { siteConfig } from "@/config/site";

interface BrandProps {
  size?: "sm" | "md";
  /** "dark" for the navy bars, "light" for white surfaces such as the admin sidebar. */
  on?: "dark" | "light";
}

/** Logo mark in a gold tile, with the two-tone wordmark beside it. */
export function Brand({ size = "md", on = "dark" }: BrandProps) {
  const name = siteConfig.name;
  return (
    <span className="flex items-center gap-2.5">
      <span className={`grid shrink-0 place-items-center rounded-lg bg-gold ${size === "sm" ? "size-8" : "size-9"}`}>
        <Image src="/brand/roomify-mark.png" alt="" width={20} height={25} priority className="h-5 w-auto" />
      </span>
      <span className={`font-bold tracking-tight ${on === "dark" ? "text-white" : "text-ink"} ${size === "sm" ? "text-base" : "text-lg"}`}>
        {name.slice(0, siteConfig.nameSplit)}
        <span className="text-gold">{name.slice(siteConfig.nameSplit)}</span>
      </span>
    </span>
  );
}
