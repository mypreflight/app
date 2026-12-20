import type { LiveFlight } from "~/features/live-map/model/liveMap.model";
import { operatorFinUrl } from "~/features/operator/components/OperatorFin";

type Props = {
  flight: LiveFlight;
  selected: boolean;
  onSelect: (flightId: string) => void;
};

export function LiveFlightLabel({ flight, selected, onSelect }: Props) {
  const fin = operatorFinUrl(flight.operator.icaoCode);

  return (
    <button
      type="button"
      className="map-aircraft-label--live"
      aria-pressed={selected}
      aria-label={`${flight.flightNumber}, ${flight.operator.shortName}, ${flight.aircraft.registration}`}
      onClick={() => onSelect(flight.id)}
    >
      {fin && <img src={fin} alt="" className="map-aircraft-label__fin" />}
      <span className="map-aircraft-label__identity">
        <span className="map-aircraft-label__flight">{flight.flightNumber}</span>
        <span className="map-aircraft-label__registration">{flight.aircraft.registration}</span>
      </span>
    </button>
  );
}
