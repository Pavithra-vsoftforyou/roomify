import type { ReactNode } from "react";

/** Table primitives in the console style: a white card, muted uppercase header, divided rows. */
export function TableCard({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function Th({ children, align = "left" }: { children: ReactNode; align?: "left" | "right" }) {
  return (
    <th scope="col" className={`bg-canvas/60 px-4 py-3.5 text-[0.65rem] font-semibold tracking-[0.12em] whitespace-nowrap text-muted uppercase ${align === "right" ? "text-right" : ""}`}>
      {children}
    </th>
  );
}

export function Td({ children, align = "left", className = "" }: { children: ReactNode; align?: "left" | "right"; className?: string }) {
  return <td className={`px-4 py-4 align-middle ${align === "right" ? "text-right" : ""} ${className}`}>{children}</td>;
}
