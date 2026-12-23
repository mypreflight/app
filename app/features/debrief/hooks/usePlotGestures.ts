import { type PointerEvent, type RefObject, useEffect, useRef, useState } from "react";
import { panView, placeView, shareAt, spanOf, zoomView } from "~/features/debrief/model/calculation/zoom.calculation";
import type { PlotView, PlotZoom } from "~/features/debrief/model/plot.model";

const LINE_PIXELS = 16;
const WHEEL_RATE = 1 / 240;
const PINCH_RATE = 1 / 60;

type Drag = {
  kind: "drag";
  pointerId: number;
  originX: number;
  view: PlotView;
};

type Pinch = {
  kind: "pinch";
  distance: number;
  span: number;
  anchor: number;
};

type Spread = {
  distance: number;
  middle: number;
};

type Options = {
  ref: RefObject<HTMLDivElement | null>;
  left: number;
  width: number;
  zoom: PlotZoom;
};

type PlotGestures = {
  isDragging: boolean;
  press: (event: PointerEvent<HTMLDivElement>) => boolean;
  move: (event: PointerEvent<HTMLDivElement>) => boolean;
  release: (event: PointerEvent<HTMLDivElement>) => void;
};

function wheelPixels(event: WheelEvent, delta: number): number {
  return event.deltaMode === WheelEvent.DOM_DELTA_LINE ? delta * LINE_PIXELS : delta;
}

function spreadOf(touches: Map<number, number>): Spread {
  const [first, second] = [...touches.values()];

  return { distance: Math.max(Math.abs(second - first), 1), middle: (first + second) / 2 };
}

export function usePlotGestures({ ref, left, width, zoom }: Options): PlotGestures {
  const touches = useRef(new Map<number, number>());
  const gesture = useRef<Drag | Pinch | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const latest = useRef({ left, width, zoom });
  latest.current = { left, width, zoom };

  useEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    const turn = (event: WheelEvent) => {
      const { view, least, change } = latest.current.zoom;

      if (event.ctrlKey || event.metaKey) {
        const offset = event.clientX - element.getBoundingClientRect().left - latest.current.left;
        const factor = 2 ** (wheelPixels(event, event.deltaY) * (event.ctrlKey ? PINCH_RATE : WHEEL_RATE));
        event.preventDefault();
        change(zoomView(view, factor, shareAt(view, offset / latest.current.width), least));
        return;
      }

      const sideways = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;

      if (view !== null && (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY))) {
        event.preventDefault();
        change(panView(view, (wheelPixels(event, sideways) / latest.current.width) * spanOf(view)));
      }
    };

    element.addEventListener("wheel", turn, { passive: false });

    return () => element.removeEventListener("wheel", turn);
  }, [ref]);

  const ratioAt = (event: PointerEvent<HTMLDivElement>, clientX: number) =>
    (clientX - event.currentTarget.getBoundingClientRect().left - left) / width;

  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") {
      if (event.button !== 0 || zoom.view === null) {
        return false;
      }

      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.current = { kind: "drag", pointerId: event.pointerId, originX: event.clientX, view: zoom.view };
      setIsDragging(true);

      return true;
    }

    touches.current.set(event.pointerId, event.clientX);

    if (touches.current.size !== 2) {
      return false;
    }

    const { distance, middle } = spreadOf(touches.current);
    gesture.current = {
      kind: "pinch",
      distance,
      span: spanOf(zoom.view),
      anchor: shareAt(zoom.view, ratioAt(event, middle)),
    };

    return true;
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;

    if (touches.current.has(event.pointerId)) {
      touches.current.set(event.pointerId, event.clientX);
    }

    if (current?.kind === "drag" && current.pointerId === event.pointerId) {
      zoom.change(panView(current.view, (-(event.clientX - current.originX) / width) * spanOf(current.view)));

      return true;
    }

    if (current?.kind === "pinch" && touches.current.size >= 2) {
      const { distance, middle } = spreadOf(touches.current);
      const ratio = Math.min(Math.max(ratioAt(event, middle), 0), 1);
      zoom.change(placeView(current.span * (current.distance / distance), current.anchor, ratio, zoom.least));

      return true;
    }

    return current !== null;
  };

  const release = (event: PointerEvent<HTMLDivElement>) => {
    touches.current.delete(event.pointerId);

    if (gesture.current?.kind === "pinch" ? touches.current.size < 2 : true) {
      gesture.current = null;
      setIsDragging(false);
    }
  };

  return { isDragging, press, move, release };
}
