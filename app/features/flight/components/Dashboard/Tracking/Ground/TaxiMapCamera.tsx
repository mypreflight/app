import L from "leaflet";
import { useContext, useEffect } from "react";
import { useMap } from "react-leaflet";
import {
  LIFT_ZOOM,
  PULL_BACK_SECONDS,
  ViewLeaving,
} from "~/features/flight/components/Dashboard/Tracking/View/viewLeaving";
import type { FoundGround } from "~/features/flight/model/groundSearch.model";
import { FLIGHT_COLOR } from "~/shared/lib/mapColors";
import { frameSize, mapTurn, pivotAt, turnNorthUp } from "~/shared/lib/mapTurn";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import type { Coordinates } from "~/shared/models/coordinates";

const FLIGHT_SECONDS = 0.8;
const CLOSEST_ZOOM = 17.4;
const FOUND_PADDING: L.PointTuple = [90, 90];
const AIRPORT_PADDING: L.PointTuple = [32, 32];

function flight() {
  return { animate: !prefersReducedMotion(), duration: FLIGHT_SECONDS };
}

type FoundProps = {
  found: FoundGround | null;
};

/** Goes to what the search found and rings it, or draws the whole length of a taxiway. */
export function FoundOnGround({ found }: FoundProps) {
  const map = useMap();

  useEffect(() => {
    if (found === null) return;

    const { place, lines } = found;
    const points = place === null ? lines.flat() : [place];
    map.flyToBounds(L.latLngBounds(points), { ...flight(), maxZoom: CLOSEST_ZOOM, padding: FOUND_PADDING });
    const mark =
      place === null
        ? L.polyline(lines, { color: FLIGHT_COLOR, weight: 6, opacity: 0.55, interactive: false })
        : L.circleMarker(place, { radius: 20, color: FLIGHT_COLOR, weight: 3, fill: false, interactive: false });
    mark.addTo(map);

    return () => {
      mark.remove();
    };
  }, [map, found]);

  return null;
}

type WholeAirportProps = {
  shape: Coordinates[];
  /** Counts how many times the pilot asked for it. */
  asked: number;
};

export function WholeAirport({ shape, asked }: WholeAirportProps) {
  const map = useMap();

  useEffect(() => {
    if (asked === 0 || shape.length === 0) return;

    const points = shape.map(({ latitude, longitude }): L.LatLngTuple => [latitude, longitude]);
    map.flyToBounds(L.latLngBounds(points), { ...flight(), padding: AIRPORT_PADDING });
  }, [map, shape, asked]);

  return null;
}

/** Takeoff: the map draws back around the aircraft while the airport fades, then hands over to the route's map, which has north up. */
export function PullBack() {
  const map = useMap();
  const lift = useContext(ViewLeaving);

  useEffect(() => {
    if (lift === null) return;

    map.stop();
    map.getContainer().classList.add("map-lifting");
    const pullBack = () => {
      map.once("moveend", lift.release);
      map.flyTo([lift.from.latitude, lift.from.longitude], LIFT_ZOOM, { duration: PULL_BACK_SECONDS });
    };
    if (mapTurn(map) === 0) pullBack();
    else {
      map.once("turnend", pullBack);
      turnNorthUp(map, pivotAt(map, frameSize(map).divideBy(2)));
    }

    return () => {
      map.off("turnend", pullBack);
      map.off("moveend", lift.release);
    };
  }, [map, lift]);

  return null;
}
