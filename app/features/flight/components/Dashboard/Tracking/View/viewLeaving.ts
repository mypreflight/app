import { createContext, useContext } from "react";
import { toMapLibreZoom } from "~/shared/lib/mapCameraView";
import type { Coordinates } from "~/shared/models/coordinates";
import type { GlobeEntryCamera } from "~/shared/ui/Globe/GlobeMap";

/** How far the airport's map pulls back before the route's map takes over at the same place and scale. */
export const LIFT_ZOOM = 12.7;

export const PULL_BACK_SECONDS = 1.1;

/** Lets the route's map through even if the airport's map never got to move. */
const LONGEST_PULL_BACK_MS = 2000;

const NO_PADDING = { top: 0, bottom: 0, left: 0, right: 0 };

/** Takeoff as one movement over two maps: the airport's map pulls back, then the route's goes on from there. */
export type Lift = {
  from: Coordinates;
  /** Where the route's map opens, held until the airport's map has pulled back. */
  camera: GlobeEntryCamera;
  release: () => void;
  released: Promise<void>;
};

export function createLift({ latitude, longitude }: Coordinates): Lift {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  window.setTimeout(release, LONGEST_PULL_BACK_MS);

  return {
    from: { latitude, longitude },
    release,
    released,
    camera: {
      key: "lift",
      read: () => ({
        center: [longitude, latitude],
        zoom: toMapLibreZoom(LIFT_ZOOM),
        bearing: 0,
        pitch: 0,
        padding: NO_PADDING,
      }),
      release: released,
    },
  };
}

/** The lift the view around this is leaving by, or null while the view stays. */
export const ViewLeaving = createContext<Lift | null>(null);

export function useIsViewLeaving(): boolean {
  return useContext(ViewLeaving) !== null;
}
