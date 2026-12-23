import type { PlotDomain, PlotView } from "~/features/debrief/model/plot.model";
import { lerp } from "~/shared/lib/easing";

const WHOLE: PlotView = { start: 0, end: 1 };
const ROUNDING = 1e-6;

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

export function spanOf(view: PlotView | null): number {
  const { start, end } = view ?? WHOLE;

  return end - start;
}

export function leastShare([from, to]: PlotDomain, least: number): number {
  return Math.min(1, least / Math.abs(to - from));
}

export function shareOf([from, to]: PlotDomain, value: number): number {
  return (value - from) / (to - from);
}

export function isWithinDomain(domain: PlotDomain, value: number): boolean {
  const share = shareOf(domain, value);

  return share >= -ROUNDING && share <= 1 + ROUNDING;
}

export function viewedDomain([from, to]: PlotDomain, view: PlotView | null): PlotDomain {
  const { start, end } = view ?? WHOLE;

  return [lerp(from, to, start), lerp(from, to, end)];
}

export function shareAt(view: PlotView | null, ratio: number): number {
  return (view ?? WHOLE).start + clamp(ratio, 0, 1) * spanOf(view);
}

export function placeView(span: number, anchor: number, ratio: number, least: number): PlotView | null {
  const fitted = clamp(span, least, 1);

  if (fitted >= 1) {
    return null;
  }

  const start = clamp(anchor - ratio * fitted, 0, 1 - fitted);

  return { start, end: start + fitted };
}

export function zoomView(view: PlotView | null, factor: number, anchor: number, least: number): PlotView | null {
  const span = spanOf(view);

  return placeView(span * factor, anchor, (anchor - (view ?? WHOLE).start) / span, least);
}

export function panView(view: PlotView | null, shift: number): PlotView | null {
  if (view === null) {
    return null;
  }

  const start = clamp(view.start + shift, 0, 1 - spanOf(view));

  return { start, end: start + spanOf(view) };
}

export function revealInView(view: PlotView | null, share: number): PlotView | null {
  if (view === null || (share >= view.start - ROUNDING && share <= view.end + ROUNDING)) {
    return view;
  }

  return panView(view, share < view.start ? share - view.start : share - view.end);
}

export function focusWithin(view: PlotView | null, share: number): number {
  const { start, end } = view ?? WHOLE;

  return share >= start - ROUNDING && share <= end + ROUNDING ? share : (start + end) / 2;
}
