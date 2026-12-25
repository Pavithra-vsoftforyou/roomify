"use client";

import { useState } from "react";
import { labelStep, niceCeiling, showLabel } from "@/components/admin/charts/axis";
import type { ChartSeries } from "@/types/admin";

const WIDTH = 320;
const HEIGHT = 240;
const PAD = { top: 12, right: 8, bottom: 28, left: 36 };

/** One series of bars in the ink colour, rounded at the data end and anchored to the baseline. */
export function BookingsChart({ series }: { series: ChartSeries }) {
  const [active, setActive] = useState<number | null>(null);
  const data = series.points;

  const max = Math.max(0, ...data.map((point) => point.bookings));
  const top = max <= 4 ? 5 : Math.ceil(niceCeiling(max));
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const slot = plotWidth / data.length;
  const barWidth = Math.min(slot * 0.72, 48);
  const corner = Math.min(4, barWidth / 2);
  const y = (value: number) => PAD.top + plotHeight - (value / top) * plotHeight;
  const ticks = Array.from(new Set([0, 0.25, 0.5, 0.75, 1].map((fraction) => Math.round(fraction * top))));
  const step = labelStep(series, slot);
  const unit = series.kind === "month" ? "month" : "day";

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Bookings per ${unit}`} className="w-full" onMouseLeave={() => setActive(null)}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" strokeDasharray="3 4" />
            <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{tick}</text>
          </g>
        ))}
        {data.map((point, index) => {
          const left = PAD.left + index * slot + (slot - barWidth) / 2;
          const height = Math.max(0, y(0) - y(point.bookings));
          return (
            <g key={point.label} onMouseEnter={() => setActive(index)}>
              {/* Hit target wider than the bar. */}
              <rect x={PAD.left + index * slot} y={PAD.top} width={slot} height={plotHeight} fill="transparent" />
              {height > corner ? (
                <path
                  d={`M${left},${y(0)} v${-(height - corner)} a${corner},${corner} 0 0 1 ${corner},${-corner} h${barWidth - 2 * corner} a${corner},${corner} 0 0 1 ${corner},${corner} v${height - corner} z`}
                  fill="var(--ink)"
                  opacity={active === null || active === index ? 1 : 0.6}
                />
              ) : (
                <rect x={left} y={y(0) - 2} width={barWidth} height={2} fill="var(--line)" />
              )}
              {showLabel(index, data.length, step) && (
                <text x={left + barWidth / 2} y={HEIGHT - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">{point.label}</text>
              )}
            </g>
          );
        })}
      </svg>
      {active !== null && (
        <figcaption
          role="status"
          className="pointer-events-none absolute top-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-md"
          style={{ left: `${((PAD.left + active * slot + slot / 2) / WIDTH) * 100}%`, transform: "translateX(-50%)" }}
        >
          <span className="block text-muted">{data[active]?.title}</span>
          <span className="font-semibold tabular-nums">{data[active]?.bookings ?? 0} {data[active]?.bookings === 1 ? "booking" : "bookings"}</span>
        </figcaption>
      )}
    </figure>
  );
}
