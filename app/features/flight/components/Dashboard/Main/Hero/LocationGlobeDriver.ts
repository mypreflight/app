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
import type { GlobeFlight, LocationGlobeFrame } from "~/features/flight/model/locationGlobe.model";
import { backOut, clampUnit, cubicInOut, sineInOut, smootherStep, smoothStep } from "~/shared/lib/easing";
import {
  cumulativeAngles,
  destinationPoint,
  initialBearing,
  pointAlongGreatCircle,
  pointAlongPolyline,
  polylinePrefix,
} from "~/shared/lib/greatCircle";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import type { GlobeCameraState } from "~/shared/ui/Globe/GlobeMap";
import { facesCamera, type Projector, type ScreenPoint, screenPathData } from "~/shared/ui/Globe/screenProjection";

export type LocationGlobeView = "globe" | "ground";

export type GlobeEndpoint = {
  position: LatLngTuple;
  code: string;
};

export type LocationGlobeScene = {
  destination: GlobeEndpoint;
  origin: GlobeEndpoint | null;
  // The path flown from the origin, drawn in place of the great circle; null when none was recorded
  route: LatLngTuple[] | null;
  ground: LatLngTuple;
  groundZoom: number;
  stacked: boolean;
  flight: GlobeFlight | null;
};

export type GlobeOrigin = {
  cell: HTMLElement;
  camera: GlobeCameraState;
  centre: ScreenPoint;
  silhouette: number | null;
};

type Motion = {
  rise: number;
  progress: number;
  depth: number;
  sink: number;
};

type PlanePose = {
  at: LatLngTuple;
  behind: LatLngTuple;
  ahead: LatLngTuple;
  alpha: number;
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
  hit: HTMLElement | null;
};

const RISE_MS = 1100;
const REPLAY_MS = 3600;
const FLIGHT_REPLAY_MS = 2600;
const START_TIMEOUT_MS = 1500;
const ROUTE_STEPS = 120;
const HEADING_PROBE = 0.004;
const PLANE_FADE = 35.5;
const PLANE_DIVE_FADE = 0.3;
const PLANE_SCALE_MIN = 0.7;
const PLANE_SCALE_MAX = 1.15;
const PLANE_SCALE_SPAN = 40;
const TRACK_PROBE = 0.01;
const FOCUS_DEPTH = 1.2;
const LABEL_CLEARANCE = 72;
const LABEL_GAP = 9;
const LABEL_RISE = 25;
const LABEL_DROP = 7;
const PIN_IN_MS = 320;
const PIN_OUT_MS = 140;
const PIN_EASING = "cubic-bezier(0.2, 1.3, 0.4, 1)";
const FADE_STOPS = 16;
const FADE_WIDTH_PERCENT = 42;
const CORNER_RADIUS = 15;
const MAX_ZOOM = 16;
const SINK_STEP = 0.002;
const GROUND_DEPTH = 0.05;
const NO_PADDING = { top: 0, bottom: 0, left: 0, right: 0 };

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

function offsetAwayFrom(at: ScreenPoint, other: ScreenPoint | null, width: number): ScreenPoint {
  if (other === null || Math.hypot(at.x - other.x, at.y - other.y) >= LABEL_CLEARANCE) {
    return { x: LABEL_GAP, y: -LABEL_RISE };
  }

  return {
    x: at.x >= other.x ? LABEL_GAP : -LABEL_GAP - width,
    y: at.y <= other.y ? -LABEL_RISE : LABEL_DROP,
  };
}

function labelOffset(at: ScreenPoint, other: ScreenPoint | null, width: number, frameWidth: number): ScreenPoint {
  const offset = offsetAwayFrom(at, other, width);
  const pastRightEdge = at.x + offset.x + width > frameWidth;

  return pastRightEdge ? { x: -LABEL_GAP - width, y: offset.y } : offset;
}

function screenHeading(behind: ScreenPoint, ahead: ScreenPoint): number {
  return (Math.atan2(ahead.x - behind.x, behind.y - ahead.y) * 180) / Math.PI;
}

function planeScale(originAt: ScreenPoint | null, destinationAt: ScreenPoint | null): number {
  if (originAt === null || destinationAt === null) {
    return PLANE_SCALE_MAX;
  }

  const span = Math.hypot(destinationAt.x - originAt.x, destinationAt.y - originAt.y);

  return Math.min(PLANE_SCALE_MAX, Math.max(PLANE_SCALE_MIN, span / PLANE_SCALE_SPAN));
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
  private route: LatLngTuple[] = [];
  private line: LatLngTuple[] = [];
  private measure: number[] = [];
  private readonly labelWidths = new Map<HTMLElement, number>();
  private motion: Motion = { rise: 0, progress: 0, depth: 0, sink: 0 };
  private animation = 0;
  private startTimer = 0;
  private started = false;
  private lift = 0;
  private requestedView: LocationGlobeView = "globe";
  private readonly opensWithReplay: boolean;

  constructor(box: HTMLElement, scene: LocationGlobeScene, style: StyleSpecification, opensWithReplay: boolean) {
    this.opensWithReplay = opensWithReplay;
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
      hit: box.querySelector<HTMLElement>('[data-globe-part="hit"]'),
    };
    this.scene = scene;
    this.measureRoute();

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
    const routeChanged =
      scene.origin !== this.scene.origin ||
      scene.destination !== this.scene.destination ||
      scene.route !== this.scene.route;
    const flightChanged = scene.flight !== this.scene.flight;
    this.scene = scene;
    if (routeChanged) this.labelWidths.clear();
    if (routeChanged || flightChanged) this.measureRoute();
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

  origin(): GlobeOrigin | null {
    const canvas = this.map.getCanvas();
    if (!this.started || canvas.clientWidth === 0) return null;

    const bounds = canvas.getBoundingClientRect();
    const ratio = bounds.width / canvas.clientWidth;
    const { lng, lat } = this.map.getCenter();
    const at = this.map.project([lng, lat]);
    const { depth, sink } = this.motion;

    return {
      cell: this.parts.cell,
      camera: {
        center: [lng, lat],
        zoom: this.map.getZoom() + Math.log2(ratio),
        bearing: this.map.getBearing(),
        pitch: this.map.getPitch(),
        padding: NO_PADDING,
      },
      centre: { x: bounds.left + at.x * ratio, y: bounds.top + at.y * ratio },
      silhouette:
        depth > GROUND_DEPTH ? null : silhouetteRadius(this.globeFrame(), depth, sunkAmount(sink, depth)) * ratio,
    };
  }

  destroy() {
    window.clearTimeout(this.startTimer);
    window.cancelAnimationFrame(this.animation);
    this.resizeObserver.disconnect();
    this.map.remove();
  }

  private measureRoute() {
    const { origin, destination, route, flight } = this.scene;
    this.route = flight === null ? (route ?? routeBetween(origin, destination)) : flight.route;
    this.line = flight === null ? this.route : flight.flown;
    this.measure = cumulativeAngles(this.line);
  }

  private replayDuration(): number {
    if (this.scene.flight === null) return REPLAY_MS;

    return this.line.length > 1 ? FLIGHT_REPLAY_MS : 0;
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

    if (!this.opensWithReplay) {
      this.motion = { ...this.motion, rise: 1, progress: 1 };
      this.frame();
      return;
    }

    this.intro();
  }

  private middle(): LatLngTuple {
    const { origin, destination, route, flight } = this.scene;
    if (flight === null && route !== null) return pointAlongPolyline(this.line, this.measure, 0.5);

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
    const replayMs = this.replayDuration();
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = now - start;
      const done = elapsed >= RISE_MS + replayMs;
      this.motion.rise = clampUnit(elapsed / RISE_MS);
      this.motion.progress = done ? 1 : replayMs === 0 ? 0 : clampUnit((elapsed - RISE_MS) / replayMs);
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
    if (shown) pin.hidden = false;

    if (instant || prefersReducedMotion()) {
      pin.style.opacity = shown ? "1" : "0";
      pin.hidden = !shown;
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
      pin.hidden = !shown;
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

    const centre = this.focus();
    const offset = principalOffset(frame, depth);
    this.map.jumpTo({
      center: lngLat(centre),
      zoom: globeZoom(frame, centre[0], depth, sunk),
      padding: { top: Math.max(0, 2 * offset), bottom: Math.max(0, -2 * offset), left: 0, right: 0 },
    });
    this.map.triggerRepaint();
  }

  private focus(): LatLngTuple {
    const { depth, progress } = this.motion;
    const { destination, ground, flight } = this.scene;

    if (flight !== null) {
      return depth > 0 ? pointAlongGreatCircle(this.middle(), ground, smoothStep(depth / FOCUS_DEPTH)) : this.middle();
    }

    return depth > 0 ? ground : pointAlongGreatCircle(this.middle(), destination.position, sineInOut(progress));
  }

  private planePose(flownShare: number): PlanePose | null {
    const { origin, destination, flight } = this.scene;
    const { depth } = this.motion;
    const moving = this.line.length > 1 && flownShare < 1;
    const along = (share: number) => pointAlongPolyline(this.line, this.measure, clampUnit(share));
    const travelling = (alpha: number): PlanePose => ({
      at: along(flownShare),
      behind: along(flownShare - HEADING_PROBE),
      ahead: along(flownShare + HEADING_PROBE),
      alpha,
    });

    if (flight === null) {
      const alpha = depth > 0 || origin === null ? 0 : clampUnit((1 - flownShare) * PLANE_FADE);
      return alpha === 0 || this.line.length < 2 ? null : travelling(alpha);
    }

    const alpha = clampUnit(1 - depth / PLANE_DIVE_FADE);
    if (flight.aircraft === null || alpha === 0) return null;
    if (moving) return travelling(alpha);

    const { position, track } = flight.aircraft;
    const bearing = track ?? initialBearing(position[0], position[1], destination.position[0], destination.position[1]);

    return { at: position, behind: position, ahead: destinationPoint(position, bearing, TRACK_PROBE), alpha };
  }

  private placeHit(x: number, y: number, radius: number) {
    const { hit, cell } = this.parts;
    if (hit === null) return;

    const width = cell.clientWidth;
    const height = cell.clientHeight;
    const round = x - radius >= 0 && x + radius <= width && y - radius >= 0 && y + radius <= height;
    hit.style.left = round ? `${(x - radius).toFixed(1)}px` : "0px";
    hit.style.top = round ? `${(y - radius).toFixed(1)}px` : "0px";
    hit.style.width = round ? `${(2 * radius).toFixed(1)}px` : `${width}px`;
    hit.style.height = round ? `${(2 * radius).toFixed(1)}px` : `${height}px`;
    hit.style.borderRadius = round ? "50%" : "";
  }

  private labelWidth(label: HTMLElement): number {
    const known = this.labelWidths.get(label);
    if (known !== undefined) return known;

    const width = label.offsetWidth;
    this.labelWidths.set(label, width);
    return width;
  }

  private draw() {
    const { cell, rim, planned, flown, plane, pin } = this.parts;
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

    const rimX = frame.width / 2;
    const rimY = cell.clientHeight / 2 + principalOffset(frame, depth);
    const radius = silhouetteRadius(frame, depth, sunkAmount(sink, depth));
    rim.setAttribute("cx", String(rimX));
    rim.setAttribute("cy", String(rimY));
    rim.setAttribute("r", String(Math.max(0, radius - 0.5)));
    rim.style.opacity = String(rimOpacity(depth));
    this.placeHit(rimX, rimY, radius);

    const flownShare = depth > 0 ? 1 : sineInOut(progress);
    const lineAlpha = routeOpacity(depth);

    if (this.route.length > 1 && lineAlpha > 0) {
      planned.setAttribute("d", screenPathData(this.route, project));
      flown.setAttribute(
        "d",
        this.line.length > 1 && flownShare > 0
          ? screenPathData(polylinePrefix(this.line, this.measure, flownShare), project)
          : "",
      );
      planned.style.opacity = String(0.55 * lineAlpha);
      flown.style.opacity = String(lineAlpha);
    } else {
      planned.setAttribute("d", "");
      flown.setAttribute("d", "");
    }

    const dotAlpha = String(endpointOpacity(depth));
    const textAlpha = String(labelOpacity(depth));
    const originAt = origin === null ? null : visible(origin.position);
    const destinationAt = visible(destination.position);
    const place = (dot: SVGGElement, label: HTMLElement, at: ScreenPoint | null, other: ScreenPoint | null) => {
      dot.style.opacity = at === null ? "0" : dotAlpha;
      label.style.opacity = at === null ? "0" : textAlpha;
      if (at === null) return;
      const offset = labelOffset(at, other, this.labelWidth(label), frame.width);
      dot.setAttribute("transform", `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`);
      label.style.transform = `translate(${(at.x + offset.x).toFixed(1)}px, ${(at.y + offset.y).toFixed(1)}px)`;
    };
    place(this.parts.originDot, this.parts.originLabel, originAt, destinationAt);
    place(this.parts.destinationDot, this.parts.destinationLabel, destinationAt, originAt);

    const pose = this.planePose(flownShare);
    const planeAt = pose === null ? null : visible(pose.at);
    if (pose !== null && planeAt !== null) {
      const heading = screenHeading(project(pose.behind), project(pose.ahead));
      const scale = planeScale(originAt, destinationAt);
      plane.setAttribute(
        "transform",
        `translate(${planeAt.x.toFixed(1)} ${planeAt.y.toFixed(1)}) rotate(${heading.toFixed(1)}) scale(${scale.toFixed(3)})`,
      );
      plane.style.opacity = String(pose.alpha);
    } else {
      plane.style.opacity = "0";
    }

    const pinAt = project(ground);
    pin.style.transform = `translate(${pinAt.x.toFixed(1)}px, ${pinAt.y.toFixed(1)}px)`;
  }
}
