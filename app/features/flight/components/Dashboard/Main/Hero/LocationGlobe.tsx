import { useThemeMode } from "flowbite-react";
import type { LatLngTuple } from "leaflet";
import React, {
  type MouseEvent,
  type ReactNode,
  type RefObject,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router";
import {
  type GlobeEndpoint,
  type GlobeOrigin,
  LocationGlobeDriver,
  type LocationGlobeScene,
  type LocationGlobeView,
  PLANE_PATH,
} from "~/features/flight/components/Dashboard/Main/Hero/LocationGlobeDriver";
import type { GlobeFlight } from "~/features/flight/model/locationGlobe.model";
import { locationGlobeBasemap } from "~/features/flight/model/mapper/locationGlobeStyle.mapper";
import { clampUnit } from "~/shared/lib/easing";
import { composeGlobeStyle, type GlobeOverlay } from "~/shared/lib/globeStyle";
import { loadBasemapStyles, OFFLINE_BASEMAP_STYLES } from "~/shared/lib/versatilesBasemap";

export type GlobeLink = {
  to: string;
  label: string;
  onIntent: (origin: GlobeOrigin | null) => void;
  onOpen: (origin: GlobeOrigin | null) => void;
};

export type GlobePress = {
  label: string;
  onPress: () => void;
};

type Props = {
  destination: GlobeEndpoint;
  origin: GlobeEndpoint | null;
  // The path flown from the origin, drawn in place of the great circle; null when none was recorded
  route: LatLngTuple[] | null;
  flight: GlobeFlight | null;
  ground: LatLngTuple;
  groundZoom: number;
  view: LocationGlobeView;
  replay: number;
  stacked: boolean;
  pin: ReactNode;
  link?: GlobeLink;
  press?: GlobePress;
  opensWithReplay?: boolean;
  onUnavailable: () => void;
};

const GLOBE_HIT =
  "location-globe-hit pointer-events-auto absolute rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";

const NO_OVERLAY: GlobeOverlay = { sources: {}, layers: [] };

function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function scrollParent(element: HTMLElement): HTMLElement | null {
  let parent = element.parentElement;

  while (parent !== null) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === "auto" || overflowY === "scroll") return parent;
    parent = parent.parentElement;
  }

  return null;
}

function hiddenShare(band: HTMLElement, scroller: HTMLElement | null): number {
  const { top, height } = band.getBoundingClientRect();
  if (height === 0) return 0;

  const visibleTop =
    scroller === null
      ? 0
      : scroller.getBoundingClientRect().top + (Number.parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0);

  return clampUnit((visibleTop - top) / height);
}

function useScrollSink(room: RefObject<HTMLDivElement | null>, driver: RefObject<LocationGlobeDriver | null>) {
  useEffect(() => {
    const band = room.current;
    if (band === null) return;

    const scroller = scrollParent(band);
    const target: HTMLElement | Window = scroller ?? window;
    let frame = 0;
    const measure = () => {
      frame = 0;
      driver.current?.setSink(hiddenShare(band, scroller));
    };
    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(measure);
    };

    measure();
    target.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      window.cancelAnimationFrame(frame);
      target.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [room, driver]);
}

export function LocationGlobe({
  destination,
  origin,
  route,
  flight,
  ground,
  groundZoom,
  view,
  replay,
  stacked,
  pin,
  link,
  press,
  opensWithReplay = true,
  onUnavailable,
}: Props) {
  const { computedMode } = useThemeMode();
  const dark = computedMode === "dark";
  const basemaps = use(loadBasemapStyles()) ?? OFFLINE_BASEMAP_STYLES;
  const style = useMemo(
    () => composeGlobeStyle(locationGlobeBasemap(basemaps[dark ? "dark" : "light"], dark), NO_OVERLAY),
    [basemaps, dark],
  );
  const [initialStyle] = useState(style);
  const scene = useMemo(
    (): LocationGlobeScene => ({ destination, origin, route, ground, groundZoom, stacked, flight }),
    [destination, origin, route, ground, groundZoom, stacked, flight],
  );
  const [initialScene] = useState(scene);
  const boxRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const driver = useRef<LocationGlobeDriver | null>(null);
  const shown = useRef({ view, replay, style });
  const [unavailable] = useState(() => onUnavailable);
  const [replaysOnOpen] = useState(opensWithReplay);

  useEffect(() => {
    const box = boxRef.current;
    if (box === null) return;

    let instance: LocationGlobeDriver;
    try {
      instance = new LocationGlobeDriver(box, initialScene, initialStyle, replaysOnOpen);
    } catch (err) {
      console.error("Cannot draw the location globe", err);
      unavailable();
      return;
    }
    driver.current = instance;

    return () => {
      instance.destroy();
      driver.current = null;
    };
  }, [initialScene, initialStyle, unavailable, replaysOnOpen]);

  useLayoutEffect(() => {
    driver.current?.update(scene);
  }, [scene]);

  useEffect(() => {
    const current = driver.current;
    if (current === null) return;

    if (shown.current.style !== style) current.setStyle(style);
    if (shown.current.replay !== replay) current.replay();
    else if (shown.current.view !== view) current.show(view);
    shown.current = { view, replay, style };
  }, [view, replay, style]);

  useScrollSink(roomRef, driver);

  return (
    <div ref={boxRef} className="@container absolute inset-0">
      <div ref={roomRef} aria-hidden={true} className="pointer-events-none absolute inset-x-0 bottom-full h-[22cqw]" />
      <div
        data-globe-part="cell"
        className="pointer-events-none absolute bottom-0 left-0 h-[calc(100%+28.3333cqw)] w-full origin-[50%_50cqw] opacity-0 will-change-transform"
      >
        <div aria-hidden={true} className="absolute inset-0">
          <div data-globe-part="map" className="size-full [&_canvas]:outline-none" />
        </div>
        <svg aria-hidden={true} className="absolute inset-0 size-full overflow-visible">
          <circle data-globe-part="rim" className="location-globe-rim" fill="none" strokeWidth={1} />
          <path
            data-globe-part="planned"
            className="location-globe-planned"
            fill="none"
            strokeWidth={2}
            strokeDasharray="4 4"
            strokeLinejoin="round"
          />
          <path
            data-globe-part="flown"
            className="location-globe-flown"
            fill="none"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <g data-globe-part="origin-dot" className="location-globe-endpoint">
            <circle r={6} />
            <circle r={4} />
          </g>
          <g data-globe-part="destination-dot" className="location-globe-endpoint">
            <circle r={6} />
            <circle r={4} />
          </g>
          <path data-globe-part="plane" className="location-globe-plane" d={PLANE_PATH} strokeWidth={1} />
        </svg>
        <span data-globe-part="origin-label" aria-hidden={true} className="location-globe-label">
          {origin?.code}
        </span>
        <span data-globe-part="destination-label" aria-hidden={true} className="location-globe-label">
          {destination.code}
        </span>
        <div data-globe-part="pin" aria-hidden={true} hidden={true} className="absolute left-0 top-0 size-0 opacity-0">
          {pin}
        </div>
        {link !== undefined && (
          <Link
            to={link.to}
            prefetch="intent"
            onPointerEnter={() => link.onIntent(driver.current?.origin() ?? null)}
            onFocus={() => link.onIntent(driver.current?.origin() ?? null)}
            data-globe-part="hit"
            aria-label={link.label}
            onClick={(event) => {
              if (event.defaultPrevented || !isPlainClick(event)) return;
              event.preventDefault();
              link.onOpen(driver.current?.origin() ?? null);
            }}
            className={GLOBE_HIT}
          />
        )}
        {link === undefined && press !== undefined && (
          <button
            type="button"
            data-globe-part="hit"
            aria-label={press.label}
            aria-haspopup="dialog"
            onClick={press.onPress}
            className={GLOBE_HIT}
          />
        )}
      </div>
    </div>
  );
}
