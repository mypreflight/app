import "~/shared/lib/maplibreSetup";
import type { LatLngTuple } from "leaflet";
import { Map as MapLibreMap, type StyleSpecification } from "maplibre-gl";
import {
  edgeFade,
  endpointOpacity,
  globeStretch,
  globeZoom,
  groundFrame,
  labelOpacity,
  principalOffset,
  rimOpacity,
  riseDrop,
  riseScale,
  routeOpacity,
  silhouetteRadius,
  sinkDrop,
  sunkAmount,
} from "~/features/flight/model/calculation/locationGlobe.calculation";
import type { LocationGlobeFrame } from "~/features/flight/model/locationGlobe.model";
import { backOut, clampUnit, cubicInOut, sineInOut, smootherStep } from "~/shared/lib/easing";
import { pointAlongGreatCircle } from "~/shared/lib/greatCircle";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { facesCamera, type Projector, type ScreenPoint, screenPathData } from "~/shared/ui/Globe/screenProjection";

export type LocationGlobeView = "globe" | "ground";

export type GlobeEndpoint = {
  position: LatLngTuple;
  code: string;
};

export type LocationGlobeScene = {
  destination: GlobeEndpoint;
  origin: GlobeEndpoint | null;
  ground: LatLngTuple;
  groundZoom: number;
  stacked: boolean;
};

type Motion = {
  rise: number;
  progress: number;
  depth: number;
  sink: number;
};

type Parts = {
  box: HTMLElement;
  cell: HTMLElement;
  map: HTMLElement;
  rim: SVGCircleElement;
  planned: SVGPathElement;
  flown: SVGPathElement;
  originDot: SVGGElement;
  destinationDot: SVGGElement;
  plane: SVGPathElement;
  originLabel: HTMLElement;
  destinationLabel: HTMLElement;
  pin: HTMLElement;
};

const RISE_MS = 1100;
const REPLAY_MS = 3600;
const START_TIMEOUT_MS = 1500;
const ROUTE_STEPS = 120;
const HEADING_PROBE = 0.004;
const PLANE_FADE = 35.5;
const PIN_IN_MS = 320;
const PIN_OUT_MS = 140;
const PIN_EASING = "cubic-bezier(0.2, 1.3, 0.4, 1)";
const FADE_STOPS = 16;
const FADE_WIDTH_PERCENT = 42;
const CORNER_RADIUS = 15;
const MAX_ZOOM = 16;
const SINK_STEP = 0.002;

export const PLANE_PATH =
  "M0,-10 C1.4,-10 1.8,-8.4 1.8,-6.6 L1.8,-2.4 L9,2 L9,3.8 L1.8,1.8 L1.3,6.2 L3.6,8 L3.6,9.3 L0,8.4 L-3.6,9.3 L-3.6,8 L-1.3,6.2 L-1.8,1.8 L-9,3.8 L-9,2 L-1.8,-2.4 L-1.8,-6.6 C-1.8,-8.4 -1.4,-10 0,-10 Z";

function lngLat([latitude, longitude]: LatLngTuple): [number, number] {
  return [longitude, latitude];
}

function part<T extends Element>(box: HTMLElement, name: string): T {
  const element = box.querySelector<T & Element>(`[data-globe-part="${name}"]`);

  if (element === null) {
    throw new Error(`The location globe has no ${name} element`);
  }

  return element;
}

function edgeFadeMask(from: number): string {
  const stops = Array.from({ length: FADE_STOPS + 1 }, (_, index) => {
    const t = index / FADE_STOPS;
    const alpha = from + (1 - from) * smootherStep(t);

    return `rgba(0,0,0,${alpha.toFixed(3)}) ${(t * FADE_WIDTH_PERCENT).toFixed(2)}%`;
  });

  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

function routeBetween(origin: GlobeEndpoint | null, destination: GlobeEndpoint): LatLngTuple[] {
  if (origin === null) {
    return [];
  }

  return Array.from({ length: ROUTE_STEPS + 1 }, (_, step) =>
    pointAlongGreatCircle(origin.position, destination.position, step / ROUTE_STEPS),
  );
}

export class LocationGlobeDriver {
  private readonly parts: Parts;
  private readonly map: MapLibreMap;
  private readonly resizeObserver: ResizeObserver;
  private scene: LocationGlobeScene;
  private route: LatLngTuple[];
  private motion: Motion = { rise: 0, progress: 0, depth: 0, sink: 0 };
  private animation = 0;
  private startTimer = 0;
  private started = false;
  private lift = 0;
  private requestedView: LocationGlobeView = "globe";

  constructor(box: HTMLElement, scene: LocationGlobeScene, style: StyleSpecification) {
    this.parts = {
      box,
      cell: part(box, "cell"),
      map: part(box, "map"),
      rim: part(box, "rim"),
      planned: part(box, "planned"),
      flown: part(box, "flown"),
      originDot: part(box, "origin-dot"),
      destinationDot: part(box, "destination-dot"),
      plane: part(box, "plane"),
      originLabel: part(box, "origin-label"),
      destinationLabel: part(box, "destination-label"),
      pin: part(box, "pin"),
    };
    this.scene = scene;
    this.route = routeBetween(scene.origin, scene.destination);

    const opening = this.middle();
    this.map = new MapLibreMap({
      container: this.parts.map,
      style,
      attributionControl: false,
      interactive: false,
      maxZoom: MAX_ZOOM,
      center: lngLat(opening),
      zoom: globeZoom({ width: box.clientWidth || 600, stretch: 0 }, opening[0], 0, 0),
      canvasContextAttributes: { antialias: true },
    });
    this.map.on("render", () => this.draw());
    this.map.once("load", () => {
      this.startTimer = window.setTimeout(() => this.begin(), START_TIMEOUT_MS);
      this.map.once("idle", () => this.begin());
    });

    this.resizeObserver = new ResizeObserver(() => {
      this.measureLift();
      this.map.resize();
      if (this.started) this.frame();
    });
    this.resizeObserver.observe(box);
    const card = box.closest<HTMLElement>("[data-globe-frame]");
    if (card !== null) this.resizeObserver.observe(card);
  }

  update(scene: LocationGlobeScene) {
    if (scene.origin !== this.scene.origin || scene.destination !== this.scene.destination) {
      this.route = routeBetween(scene.origin, scene.destination);
    }
    this.scene = scene;
    if (this.started) this.frame();
  }

  setStyle(style: StyleSpecification) {
    this.map.setStyle(style);
  }

  setSink(sink: number) {
    if (Math.abs(sink - this.motion.sink) < SINK_STEP) return;
    this.motion.sink = sink;
    if (this.started) this.frame();
  }

  show(view: LocationGlobeView) {
    this.requestedView = view;
    if (this.started) this.fly(view);
  }

  replay() {
    this.requestedView = "globe";
    if (this.started) this.intro();
  }

  destroy() {
    window.clearTimeout(this.startTimer);
    window.cancelAnimationFrame(this.animation);
    this.resizeObserver.disconnect();
    this.map.remove();
  }

  private measureLift() {
    const card = this.parts.box.closest<HTMLElement>("[data-globe-frame]");
    this.lift =
      card === null ? 0 : Math.max(0, this.parts.box.getBoundingClientRect().top - card.getBoundingClientRect().top);
  }

  private begin() {
    if (this.started) return;
    this.started = true;
    window.clearTimeout(this.startTimer);

    if (this.requestedView === "ground") {
      this.motion = { ...this.motion, rise: 1, progress: 1 };
      this.fly("ground");
      return;
    }

    this.intro();
  }

  private middle(): LatLngTuple {
    const { origin, destination } = this.scene;

    return origin === null ? destination.position : pointAlongGreatCircle(origin.position, destination.position, 0.5);
  }

  private globeFrame(): LocationGlobeFrame {
    const { clientWidth, clientHeight } = this.parts.box;

    return { width: clientWidth, stretch: globeStretch(clientWidth, clientHeight) };
  }

  private groundDepth(): number {
    const { ground, groundZoom } = this.scene;
    const frame = this.globeFrame();

    return frame.width === 0 ? 0 : Math.max(0, groundZoom - globeZoom(frame, ground[0], 0, 0));
  }

  private intro() {
    window.cancelAnimationFrame(this.animation);
    this.showPin(false, true);

    if (prefersReducedMotion()) {
      this.motion = { ...this.motion, rise: 1, progress: 1, depth: 0 };
      this.frame();
      return;
    }

    this.motion = { ...this.motion, rise: 0, progress: 0, depth: 0 };
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = now - start;
      const done = elapsed >= RISE_MS + REPLAY_MS;
      this.motion.rise = clampUnit(elapsed / RISE_MS);
      this.motion.progress = done ? 1 : clampUnit((elapsed - RISE_MS) / REPLAY_MS);
      this.frame();
      if (!done) this.animation = window.requestAnimationFrame(step);
    };
    this.animation = window.requestAnimationFrame(step);
  }

  private fly(view: LocationGlobeView) {
    window.cancelAnimationFrame(this.animation);
    const from = this.motion.depth;
    const to = view === "ground" ? this.groundDepth() : 0;
    this.motion.rise = 1;
    this.motion.progress = 1;
    if (to < from) this.showPin(false, false);

    if (prefersReducedMotion() || Math.abs(to - from) < 0.001) {
      this.motion.depth = to;
      this.frame();
      if (view === "ground") this.showPin(true, true);
      return;
    }

    const duration = 900 + 160 * Math.abs(to - from);
    const start = performance.now();
    const step = (now: number) => {
      const share = clampUnit((now - start) / duration);
      this.motion.depth = from + (to - from) * cubicInOut(share);
      this.frame();
      if (share < 1) {
        this.animation = window.requestAnimationFrame(step);
      } else if (view === "ground") {
        this.showPin(true, false);
      }
    };
    this.animation = window.requestAnimationFrame(step);
  }

  private showPin(shown: boolean, instant: boolean) {
    const { pin } = this.parts;

    if (instant || prefersReducedMotion()) {
      pin.style.opacity = shown ? "1" : "0";
      return;
    }

    const keyframes = shown
      ? [
          { opacity: 0, translate: "0 6px", scale: "0.92" },
          { opacity: 1, translate: "0 0", scale: "1" },
        ]
      : [{ opacity: Number(pin.style.opacity || 0) }, { opacity: 0 }];
    const animation = pin.animate(keyframes, { duration: shown ? PIN_IN_MS : PIN_OUT_MS, easing: PIN_EASING });
    animation.onfinish = () => {
      pin.style.opacity = shown ? "1" : "0";
    };
  }

  private frame() {
    const { box, cell } = this.parts;
    const { rise, depth, sink } = this.motion;
    const frame = this.globeFrame();
    const { width } = frame;
    if (width === 0) return;

    const eased = backOut(rise);
    const sunk = sunkAmount(sink, depth);
    const drop = riseDrop(width, eased) + sinkDrop(width, sunk);
    const clip = groundFrame(depth);
    const overhang = Math.max(0, cell.offsetHeight - box.offsetHeight - this.lift);
    const { stacked } = this.scene;
    const corners = stacked ? `${CORNER_RADIUS}px ${CORNER_RADIUS}px 0 0` : `0 ${CORNER_RADIUS}px ${CORNER_RADIUS}px 0`;
    const fade = stacked ? 1 : edgeFade(depth);
    const mask = fade > 0.999 ? "none" : edgeFadeMask(fade);

    cell.style.transform = `translateY(${drop.toFixed(2)}px) scale(${riseScale(eased).toFixed(4)})`;
    cell.style.opacity = String(clampUnit(rise * 3));
    cell.style.clipPath = clip > 0.0001 ? `inset(${(clip * overhang).toFixed(2)}px 0 0 0 round ${corners})` : "none";
    cell.style.maskImage = mask;
    cell.style.webkitMaskImage = mask;

    const centre =
      depth > 0
        ? this.scene.ground
        : pointAlongGreatCircle(this.middle(), this.scene.destination.position, sineInOut(this.motion.progress));
    const offset = principalOffset(frame, depth);
    this.map.jumpTo({
      center: lngLat(centre),
      zoom: globeZoom(frame, centre[0], depth, sunk),
      padding: { top: Math.max(0, 2 * offset), bottom: Math.max(0, -2 * offset), left: 0, right: 0 },
    });
    this.map.triggerRepaint();
  }

  private draw() {
    const { box, cell, rim, planned, flown, plane, pin } = this.parts;
    const { origin, destination, ground } = this.scene;
    const { progress, depth, sink } = this.motion;
    const frame = this.globeFrame();
    const project: Projector = (position) => {
      const projected = this.map.project(lngLat(position));
      return { x: projected.x, y: projected.y };
    };
    const visible = (position: LatLngTuple): ScreenPoint | null => {
      const at = project(position);
      return facesCamera(project, position, at) ? at : null;
    };

    rim.setAttribute("cx", String(frame.width / 2));
    rim.setAttribute("cy", String(cell.clientHeight / 2 + principalOffset(frame, depth)));
    rim.setAttribute("r", String(Math.max(0, silhouetteRadius(frame, depth, sunkAmount(sink, depth)) - 0.5)));
    rim.style.opacity = String(rimOpacity(depth));

    const flownShare = depth > 0 ? 1 : sineInOut(progress);
    const head = origin === null ? null : pointAlongGreatCircle(origin.position, destination.position, flownShare);
    const lineAlpha = routeOpacity(depth);

    if (this.route.length > 1 && head !== null && lineAlpha > 0) {
      const reached = Math.min(ROUTE_STEPS, Math.floor(flownShare * ROUTE_STEPS));
      const flownPath = flownShare < 1 ? [...this.route.slice(0, reached + 1), head] : this.route;
      planned.setAttribute("d", screenPathData(this.route, project));
      flown.setAttribute("d", flownShare > 0 ? screenPathData(flownPath, project) : "");
      planned.style.opacity = String(0.55 * lineAlpha);
      flown.style.opacity = String(lineAlpha);
    } else {
      planned.setAttribute("d", "");
      flown.setAttribute("d", "");
    }

    const dotAlpha = String(endpointOpacity(depth));
    const textAlpha = String(labelOpacity(depth));
    const place = (dot: SVGGElement, label: HTMLElement, endpoint: GlobeEndpoint | null) => {
      const at = endpoint === null ? null : visible(endpoint.position);
      dot.style.opacity = at === null ? "0" : dotAlpha;
      label.style.opacity = at === null ? "0" : textAlpha;
      if (at === null) return;
      dot.setAttribute("transform", `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`);
      label.style.transform = `translate(${(at.x + 9).toFixed(1)}px, ${(at.y - 25).toFixed(1)}px)`;
    };
    place(this.parts.originDot, this.parts.originLabel, origin);
    place(this.parts.destinationDot, this.parts.destinationLabel, destination);

    const planeAlpha = depth > 0 || origin === null ? 0 : clampUnit((1 - flownShare) * PLANE_FADE);
    const planeAt = head === null || planeAlpha === 0 ? null : visible(head);
    if (origin !== null && planeAt !== null) {
      const behind = project(
        pointAlongGreatCircle(origin.position, destination.position, Math.max(0, flownShare - HEADING_PROBE)),
      );
      const ahead = project(
        pointAlongGreatCircle(origin.position, destination.position, Math.min(1, flownShare + HEADING_PROBE)),
      );
      const heading = (Math.atan2(ahead.x - behind.x, behind.y - ahead.y) * 180) / Math.PI;
      plane.setAttribute(
        "transform",
        `translate(${planeAt.x.toFixed(1)} ${planeAt.y.toFixed(1)}) rotate(${heading.toFixed(1)}) scale(1.15)`,
      );
      plane.style.opacity = String(planeAlpha);
    } else {
      plane.style.opacity = "0";
    }

    const pinAt = project(ground);
    pin.style.transform = `translate(${pinAt.x.toFixed(1)}px, ${pinAt.y.toFixed(1)}px)`;
  }
}
