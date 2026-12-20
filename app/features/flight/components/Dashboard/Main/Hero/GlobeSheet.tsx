import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import type { LatLngTuple } from "leaflet";
import React, { type ReactNode, Suspense, useState } from "react";
import { LuGlobe, LuMapPin, LuRotateCcw } from "react-icons/lu";
import type { Airport } from "~/features/airport";
import type { GlobeGroundControl } from "~/features/flight/components/Dashboard/Main/Hero/GlobeViewControls";
import type {
  GlobeEndpoint,
  LocationGlobeView,
} from "~/features/flight/components/Dashboard/Main/Hero/LocationGlobeDriver";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

const LocationGlobe = React.lazy(() =>
  import("~/features/flight/components/Dashboard/Main/Hero/LocationGlobe").then((module) => ({
    default: module.LocationGlobe,
  })),
);

const SHEET_CONTROL =
  "inline-flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2 text-sm font-semibold text-indigo-900 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 aria-pressed:border-indigo-500 aria-pressed:bg-white aria-pressed:text-indigo-700 dark:border-indigo-200/25 dark:bg-indigo-200/10 dark:text-indigo-100 dark:hover:bg-indigo-200/15 dark:aria-pressed:border-indigo-300 dark:aria-pressed:bg-indigo-200/20 dark:aria-pressed:text-white";

type Props = {
  destination: GlobeEndpoint;
  origin: GlobeEndpoint | null;
  route: LatLngTuple[] | null;
  ground: LatLngTuple;
  groundZoom: number;
  groundControl: GlobeGroundControl;
  replayLabel: string;
  pin: ReactNode;
  airport: Pick<Airport, "iataCode" | "name">;
  arrival: ReactNode;
  close: () => void;
};

export function GlobeSheet({
  destination,
  origin,
  route,
  ground,
  groundZoom,
  groundControl,
  replayLabel,
  pin,
  airport,
  arrival,
  close,
}: Props) {
  const [view, setView] = useState<LocationGlobeView>("globe");
  const [replay, setReplay] = useState(0);
  const [unavailable, setUnavailable] = useState(false);

  return (
    <Modal size="lg" show dismissible onClose={close} className="text-gray-800 dark:text-white">
      <ModalHeader>Globe</ModalHeader>
      <ModalBody className="flex flex-col gap-5">
        {unavailable ? (
          <p className="text-sm text-gray-600 dark:text-gray-400">The globe can’t be drawn on this device.</p>
        ) : (
          <>
            <div data-globe-frame={true} className="relative mx-auto w-full max-w-[400px] pt-[28.34%]">
              <div className="relative aspect-[3/2] w-full">
                <Suspense fallback={null}>
                  <LocationGlobe
                    destination={destination}
                    origin={origin}
                    route={route}
                    flight={null}
                    ground={ground}
                    groundZoom={groundZoom}
                    view={view}
                    replay={replay}
                    stacked={true}
                    opensWithReplay={false}
                    onUnavailable={() => setUnavailable(true)}
                    pin={pin}
                  />
                </Suspense>
              </div>
            </div>
            <fieldset className="m-0 grid grid-cols-3 gap-2 border-0 p-0">
              <legend className="sr-only">Map view</legend>
              <button
                type="button"
                className={SHEET_CONTROL}
                aria-label="Show the globe"
                aria-pressed={view === "globe"}
                onClick={() => setView("globe")}
              >
                <LuGlobe className="size-4 shrink-0" aria-hidden={true} />
                Globe
              </button>
              <button
                type="button"
                className={SHEET_CONTROL}
                aria-label={groundControl.label}
                aria-pressed={view === "ground"}
                onClick={() => setView("ground")}
              >
                <LuMapPin className="size-4 shrink-0" aria-hidden={true} />
                <span className="truncate font-mono">{groundControl.title}</span>
              </button>
              <button
                type="button"
                className={SHEET_CONTROL}
                aria-label={replayLabel}
                onClick={() => {
                  setView("globe");
                  setReplay((count) => count + 1);
                }}
              >
                <LuRotateCcw className="size-4 shrink-0" aria-hidden={true} />
                Replay
              </button>
            </fieldset>
          </>
        )}
        <div className="flex flex-col gap-0.5">
          <p className="text-base font-bold text-gray-900 dark:text-white">
            <span className="font-mono">{airport.iataCode}</span> · {airport.name}
          </p>
          {arrival}
        </div>
        {!unavailable && (
          <MapAttribution className="static bg-transparent px-0 py-0 text-gray-600 dark:bg-transparent dark:text-gray-400" />
        )}
      </ModalBody>
    </Modal>
  );
}
