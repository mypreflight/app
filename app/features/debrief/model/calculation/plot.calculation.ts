import type { TracePoint } from "~/features/debrief/model/debrief.model";
import type { PlotDomain, PlotTick } from "~/features/debrief/model/plot.model";

const STEPS = [1, 2, 2.5, 5, 10];

export function tickStep(span: number, count: number): number {
  const rough = span / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));

  return (STEPS.find((step) => step * magnitude >= rough) ?? 10) * magnitude;
}

export function ticksWithin(
  [from, to]: PlotDomain,
  count: number,
  format: (value: number) => string = String,
): PlotTick[] {
  const [low, high] = from < to ? [from, to] : [to, from];
  const step = tickStep(high - low, count);
  const first = Math.ceil(low / step - 1e-9);
  const last = Math.floor(high / step + 1e-9);

  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => {
    const value = (first + index) * step;

    return { value, label: format(Math.round(value * 1000) / 1000) };
  });
}

export function domainOf(
  points: TracePoint[],
  read: (point: TracePoint) => number | null,
  least: PlotDomain,
  padding = 0.08,
): PlotDomain {
  const values = points.map(read).filter((value) => value !== null);
  const low = Math.min(least[0], ...values);
  const high = Math.max(least[1], ...values);
  const room = (high - low) * padding;

  return [low < least[0] ? low - room : low, high > least[1] ? high + room : high];
}

export function evenDomain(
  points: TracePoint[],
  read: (point: TracePoint) => number | null,
  least: number,
  most: number,
): PlotDomain {
  const widest = Math.max(least, ...points.map((point) => Math.abs(read(point) ?? 0) * 1.15));
  const reach = Math.min(widest, most);

  return [-reach, reach];
}
