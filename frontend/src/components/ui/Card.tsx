import type { ReactNode } from "react";

interface CardProps {
  title?: string;
  children: ReactNode;
}

export function Card({ title, children }: CardProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      {title && <h2 className="px-5 pt-5 pb-3 text-base font-semibold">{title}</h2>}
      {children}
    </section>
  );
}
