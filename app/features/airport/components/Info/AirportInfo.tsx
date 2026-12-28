import { AirportSignificance } from "~/features/airport/components/Info/AirportSignificance";
import { AirportSun } from "~/features/airport/components/Info/AirportSun";
import type { ManagedAirport } from "~/features/airport/model/airport.model";
import { useNow } from "~/shared/hooks/useNow";
import { MINUTE_MS } from "~/shared/lib/time";

type Props = {
  airport: Pick<ManagedAirport, "aerodromeType" | "annualPassengers" | "location" | "timezone">;
};

/** The Info tab of MyPreflight Maps: what kind of airport it is, and its sun. The local time is in the panel's header. */
export function AirportInfo({ airport }: Props) {
  const now = useNow(MINUTE_MS);

  return (
    <div className="flex flex-col gap-4 text-sm text-gray-700 dark:text-gray-200">
      <AirportSignificance airport={airport} />
      <AirportSun airport={airport} now={now.getTime()} />
    </div>
  );
}
