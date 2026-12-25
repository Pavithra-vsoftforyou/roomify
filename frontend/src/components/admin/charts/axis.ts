import type { ChartSeries } from "@/types/admin";

/** A round axis maximum a little above the largest value, so the line never touches the top. */
export function niceCeiling(max: number): number {
  if (max <= 0) return 1_000;
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const step = magnitude / 2;
  return Math.ceil((max * 1.1) / step) * step;
}

/** Which x labels to print: every month, but only every few days so 31 of them don't collide. */
export function labelStep(series: ChartSeries, widthPerPoint: number): number {
  if (series.kind === "month") return 1;
  return widthPerPoint >= 24 ? 1 : widthPerPoint >= 12 ? 2 : 5;
}

export function showLabel(index: number, count: number, step: number): boolean {
  return step === 1 || index % step === 0 || index === count - 1;
}
