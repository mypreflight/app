import type { NavigateFunction } from "react-router";
import type { GlobeOrigin } from "~/features/flight/components/Dashboard/Main/Hero/LocationGlobeDriver";
import { FOLLOWS_FLIGHT } from "~/features/flight/hooks/useTrackingView";
import type { Flight } from "~/features/flight/model/flight.model";
import { SHELL_BARS_QUERY } from "~/shared/hooks/useMediaQuery";
import { minimumGlobeZoom, silhouetteAtZoom, zoomShowingSilhouette } from "~/shared/lib/globeCamera";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { prefetchBasemapTiles } from "~/shared/lib/versatilesBasemap";
import type { GlobeCameraState } from "~/shared/ui/Globe/GlobeMap";

export type TrackingGlobeEntry = {
  camera: () => GlobeCameraState;
  ready: () => void;
  release: Promise<void>;
};

type PendingEntry = TrackingGlobeEntry & {
  flight: Flight;
  startedAt: number;
};

type ScreenOffset = {
  x: number;
  y: number;
};

const GLOBE = "tracking-globe";
const MAP_SELECTOR = "[data-tracking-map]";
const MORPH_MS = 520;
const MORPH_EASING = "cubic-bezier(0.2, 0, 0, 1)";
const HANDOVER_MS = 240;
const HANDOVER_AT_MS = MORPH_MS * 0.6;
const OPENING_RADIUS = "16px";
const MOUNT_TIMEOUT_MS = 1000;
const READY_TIMEOUT_MS = 2500;
const ENTRY_TIMEOUT_MS = 6000;

let pending: PendingEntry | null = null;

const loadFlightRouteGlobeMap = () => import("~/features/flight/components/Map/Box/FlightRouteGlobeMap");

function trackingMap(): HTMLElement | null {
  return document.querySelector<HTMLElement>(MAP_SELECTOR);
}

function entryCamera(origin: GlobeOrigin, height: number): GlobeCameraState {
  if (height === 0) return origin.camera;

  const shownZoom =
    origin.silhouette === null
      ? origin.camera.zoom
      : zoomShowingSilhouette(origin.silhouette, origin.camera.center[1], height);

  return { ...origin.camera, zoom: Math.max(shownZoom, minimumGlobeZoom(height)) };
}

function growth(origin: GlobeOrigin, camera: GlobeCameraState, height: number): number {
  if (origin.silhouette === null) return 2 ** (camera.zoom - origin.camera.zoom);
  if (origin.silhouette === 0) return 1;

  return silhouetteAtZoom(camera.zoom, camera.center[1], height) / origin.silhouette;
}

function within<T>(promise: Promise<T>, timeoutMs: number): Promise<T | null> {
  return Promise.race([promise, new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs))]);
}

function mountedMap(timeoutMs: number): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const found = trackingMap();
    if (found !== null) {
      resolve(found);
      return;
    }

    const finish = (map: HTMLElement | null) => {
      observer.disconnect();
      window.clearTimeout(timer);
      resolve(map);
    };
    const observer = new MutationObserver(() => {
      const map = trackingMap();
      if (map !== null) finish(map);
    });
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

function retimeGroup() {
  for (const animation of document.getAnimations()) {
    const { effect } = animation;
    if (effect instanceof KeyframeEffect && effect.pseudoElement === `::view-transition-group(${GLOBE})`) {
      effect.updateTiming({ duration: MORPH_MS, easing: MORPH_EASING });
    }
  }
}

function px({ x, y }: ScreenOffset): string {
  return `${x.toFixed(1)}px ${y.toFixed(1)}px`;
}

function morph(origin: GlobeOrigin, from: DOMRect, ready: Promise<void>, release: () => void) {
  const map = trackingMap();
  if (map === null) {
    release();
    return;
  }

  const root = document.documentElement;
  const to = map.getBoundingClientRect();
  const grow = growth(origin, entryCamera(origin, to.height), to.height);
  const oldCentre = { x: origin.centre.x - from.left, y: origin.centre.y - from.top };
  const newCentre = { x: to.width / 2, y: to.height / 2 };
  const shift = { x: newCentre.x - oldCentre.x, y: newCentre.y - oldCentre.y };
  const timing: KeyframeAnimationOptions = { duration: MORPH_MS, easing: MORPH_EASING, fill: "both" };

  retimeGroup();
  root.animate(
    { borderRadius: [OPENING_RADIUS, getComputedStyle(map).borderTopLeftRadius] },
    { ...timing, pseudoElement: `::view-transition-group(${GLOBE})` },
  );
  root.animate(
    {
      width: [`${from.width}px`, `${from.width}px`],
      height: [`${from.height}px`, `${from.height}px`],
      transformOrigin: [px(oldCentre), px(oldCentre)],
      translate: ["0px 0px", px(shift)],
      scale: ["1", String(grow)],
    },
    { ...timing, pseudoElement: `::view-transition-old(${GLOBE})` },
  );
  root.animate(
    {
      width: [`${to.width}px`, `${to.width}px`],
      height: [`${to.height}px`, `${to.height}px`],
      transformOrigin: [px(newCentre), px(newCentre)],
      translate: [px({ x: -shift.x, y: -shift.y }), "0px 0px"],
      scale: [String(1 / grow), "1"],
      opacity: [0, 1],
    },
    { ...timing, pseudoElement: `::view-transition-new(${GLOBE})` },
  );

  const hold = root.animate(
    { opacity: [1, 1] },
    { duration: READY_TIMEOUT_MS, pseudoElement: `::view-transition-old(${GLOBE})` },
  );
  const started = performance.now();

  void within(ready, READY_TIMEOUT_MS - HANDOVER_MS).then(() => {
    const delay = Math.max(0, HANDOVER_AT_MS - (performance.now() - started));
    root.animate(
      { opacity: [1, 0] },
      {
        duration: HANDOVER_MS,
        delay,
        easing: "ease-out",
        fill: "forwards",
        pseudoElement: `::view-transition-old(${GLOBE})`,
      },
    );
    hold.cancel();
    window.setTimeout(release, delay);
  });
}

export function canMorphIntoTracking(): boolean {
  return (
    typeof document.startViewTransition === "function" &&
    !prefersReducedMotion() &&
    window.matchMedia(SHELL_BARS_QUERY).matches
  );
}

function pendingFor(flightId: string): PendingEntry | null {
  if (pending === null || pending.flight.id !== flightId) return null;

  return performance.now() - pending.startedAt > ENTRY_TIMEOUT_MS ? null : pending;
}

function expectedMapHeight(): number {
  return document.querySelector("main")?.clientHeight ?? window.innerHeight;
}

export function warmTrackingGlobe(origin: GlobeOrigin | null) {
  void loadFlightRouteGlobeMap();
  void import("maplibre-gl").then(({ prewarm }) => prewarm());
  if (origin === null) return;

  const camera = entryCamera(origin, expectedMapHeight());
  prefetchBasemapTiles(camera.center[0], camera.center[1], camera.zoom);
}

export function trackingGlobeEntryFlight(flightId: string): Flight | null {
  return pendingFor(flightId)?.flight ?? null;
}

export function takeTrackingGlobeEntry(flightId: string): TrackingGlobeEntry | null {
  const entry = pendingFor(flightId);
  pending = null;
  return entry;
}

export function openTrackingFromGlobe(navigate: NavigateFunction, to: string, flight: Flight, origin: GlobeOrigin) {
  const root = document.documentElement;
  const from = origin.cell.getBoundingClientRect();
  let markReady = () => {};
  let markReleased = () => {};
  const ready = new Promise<void>((resolve) => {
    markReady = resolve;
  });
  const release = new Promise<void>((resolve) => {
    markReleased = resolve;
  });

  pending = {
    flight,
    startedAt: performance.now(),
    camera: () => entryCamera(origin, trackingMap()?.clientHeight ?? 0),
    ready: markReady,
    release,
  };
  warmTrackingGlobe(origin);

  origin.cell.style.viewTransitionName = GLOBE;
  root.dataset.trackingGlobeEntry = "";

  const transition = document.startViewTransition(async () => {
    await navigate(to, { flushSync: true, state: FOLLOWS_FLIGHT });
    await mountedMap(MOUNT_TIMEOUT_MS);
  });

  transition.ready.then(
    () => morph(origin, from, ready, markReleased),
    () => markReleased(),
  );
  const cleanUp = () => {
    origin.cell.style.viewTransitionName = "";
    delete root.dataset.trackingGlobeEntry;
    markReleased();
  };
  transition.finished.then(cleanUp, cleanUp);
}
