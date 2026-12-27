const AIRCRAFT =
  "M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z";

export const AIRCRAFT_ICON_PX = 48;

type Props = {
  /** Degrees from north; left out where the map turns the icon itself. */
  bearing?: number;
};

/** The flight's own aircraft, the same on every map. */
export function AircraftIcon({ bearing = 0 }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={AIRCRAFT_ICON_PX}
      height={AIRCRAFT_ICON_PX}
      className="map-aircraft-icon"
      style={{ transform: `rotate(${bearing}deg)` }}
      role="img"
      aria-label="Aircraft"
    >
      <path d={AIRCRAFT} />
    </svg>
  );
}
