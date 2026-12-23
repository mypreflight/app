import { useState } from "react";
import { leastShare } from "~/features/debrief/model/calculation/zoom.calculation";
import type { PlotDomain, PlotView, PlotZoom } from "~/features/debrief/model/plot.model";

export function usePlotZoom(domain: PlotDomain, least: number): PlotZoom {
  const [view, change] = useState<PlotView | null>(null);

  return { view, least: leastShare(domain, least), change };
}
