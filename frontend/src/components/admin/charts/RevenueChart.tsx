"use client";

import { useState } from "react";
import { labelStep, niceCeiling, showLabel } from "@/components/admin/charts/axis";
import { formatMoney } from "@/lib/format";
import type { ChartSeries } from "@/types/admin";

const WIDTH = 640;
const HEIGHT = 240;
const PAD = { top: 12, right: 16, bottom: 28, left: 56 };

/**
 * One series, so the line wears the ink colour and needs no legend. Month points across a year,
 * or day points across the chosen month. Hover shows the point's value.
 */
export function RevenueChart({ series, currency }: { series: ChartSeries; currency: string }) {
  const [active, setActive] = useState<number | null>(null);
  const data = series.points;

  const max = Math.max(0, ...data.map((point) => point.revenue));
  const top = niceCeiling(max);
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const x = (index: number) => (data.length === 1 ? PAD.left + plotWidth / 2 : PAD.left + (index / (data.length - 1)) * plotWidth);
  const y = (value: number) => PAD.top + plotHeight - (value / top) * plotHeight;
  const line = data.map((point, index) => `${index === 0 ? "M" : "L"}${x(index)},${y(point.revenue)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => fraction * top);
  const step = labelStep(series, plotWidth / Math.max(1, data.length - 1));
  const unit = series.kind === "month" ? "month" : "day";

  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Revenue by ${unit}`}
        className="w-full"
        onMouseLeave={() => setActive(null)}
        onMouseMove={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const px = ((event.clientX - bounds.left) / bounds.width) * WIDTH;
          const index = data.length === 1 ? 0 : Math.round(((px - PAD.left) / plotWidth) * (data.length - 1));
          setActive(Math.min(data.length - 1, Math.max(0, index)));
        }}
      >
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" strokeDasharray="3 4" />
            <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
              {formatMoney(tick, currency)}
            </text>
          </g>
        ))}
        {data.length > 1 && <path d={area} fill="url(#revenue-fill)" />}
        <path d={line} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {data.length === 1 && <circle cx={x(0)} cy={y(data[0]?.revenue ?? 0)} r="5" fill="var(--ink)" />}
        {data.map(
          (point, index) =>
            showLabel(index, data.length, step) && (
              <text key={point.label} x={x(index)} y={HEIGHT - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">
                {point.label}
              </text>
            ),
        )}
        {active !== null && (
          <g>
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={y(0)} stroke="var(--muted)" strokeDasharray="2 3" />
            <circle cx={x(active)} cy={y(data[active]?.revenue ?? 0)} r="5" fill="var(--ink)" stroke="var(--surface)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {active !== null && (
        <figcaption
          role="status"
          className="pointer-events-none absolute top-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-md"
          style={{ left: `${(x(active) / WIDTH) * 100}%`, transform: "translateX(-50%)" }}
        >
          <span className="block text-muted">{data[active]?.title}</span>
          <span className="font-semibold tabular-nums">{formatMoney(data[active]?.revenue ?? 0, currency)}</span>
        </figcaption>
      )}
    </figure>
  );
}
