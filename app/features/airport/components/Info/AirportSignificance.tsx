import { LuUsers } from "react-icons/lu";
import { AirportFact } from "~/features/airport/components/Info/AirportFact";
import { AirportTypeIcon } from "~/features/airport/components/Info/AirportTypeIcon";
import type { ManagedAirport } from "~/features/airport/model/airport.model";
import { airportTypeName, passengersInYear } from "~/features/airport/model/mapper/airportText.mapper";

type Props = {
  airport: Pick<ManagedAirport, "aerodromeType" | "annualPassengers">;
};

/** What kind of airport it is and its passengers a year, with who counted them. */
export function AirportSignificance({ airport: { aerodromeType, annualPassengers } }: Props) {
  if (!aerodromeType && !annualPassengers) return null;

  return (
    <AirportFact
      icon={aerodromeType ? <AirportTypeIcon type={aerodromeType} /> : <LuUsers aria-hidden className="size-4.5" />}
      title={aerodromeType ? airportTypeName(aerodromeType) : "Passengers"}
    >
      {annualPassengers && (
        <>
          <p>{passengersInYear(annualPassengers)}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">Source: {annualPassengers.source}</p>
        </>
      )}
    </AirportFact>
  );
}
