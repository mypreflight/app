import React from "react";
import { focusWithin, spanOf, zoomView } from "~/features/debrief/model/calculation/zoom.calculation";
import type { PlotZoom } from "~/features/debrief/model/plot.model";
import { ZoomControls } from "~/shared/ui/Button/ZoomControls";

const STEP = 2;

type Props = {
  label: string;
  wholeLabel: string;
  zoom: PlotZoom;
  focus: number;
};

export function PlotZoomControls({ label, wholeLabel, zoom, focus }: Props) {
  const { view, least, change } = zoom;
  const anchor = focusWithin(view, focus);

  return (
    <ZoomControls
      size="sm"
      label={label}
      wholeLabel={wholeLabel}
      isZoomed={view !== null}
      canZoomIn={spanOf(view) > least + 1e-6}
      onZoomOut={() => change(zoomView(view, STEP, anchor, least))}
      onZoomIn={() => change(zoomView(view, 1 / STEP, anchor, least))}
      onReset={() => change(null)}
    />
  );
}
