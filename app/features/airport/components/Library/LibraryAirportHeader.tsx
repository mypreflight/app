import { AirportQualityIcon } from "~/features/airport/components/Airport/AirportQualityIcon";
import { AirportShapeFrame } from "~/features/airport/components/Airport/AirportShapeFrame";
import { PinToggle } from "~/features/airport/components/Library/PinToggle";
import { usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import type { Airport } from "~/features/airport/model/airport.model";
import { useNow } from "~/shared/hooks/useNow";
import { MINUTE_MS } from "~/shared/lib/time";
import { dateToTimezoneTime, getTimezoneAbbreviation } from "~/shared/ui/Date/FormattedTimezoneTime";

type Props = {
  airport: Airport;
};

export function LibraryAirportHeader({ airport }: Props) {
  const { isPinned, pin, unpin } = usePinnedAirports();
  const now = useNow(MINUTE_MS);
  const pinned = isPinned(airport.id);

  return (
    <header className="flex items-center gap-3 px-5 pt-4 pb-2">
      <AirportShapeFrame shape={airport.shape} />
      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
          <span className="truncate">{airport.name}</span>
          <AirportQualityIcon quality={airport.dataQuality} />
        </h1>
        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
          {airport.city.name}, {airport.country.name}
        </p>
        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
          <span className="font-mono">{airport.icaoCode}</span> · <span className="font-mono">{airport.iataCode}</span>{" "}
          · Local time{" "}
          <span className="font-mono text-gray-700 dark:text-gray-300">
            {dateToTimezoneTime(now, airport.timezone)} {getTimezoneAbbreviation(now, airport.timezone)}
          </span>
        </p>
      </div>
      <PinToggle
        code={airport.iataCode}
        pinned={pinned}
        onToggle={() => (pinned ? unpin(airport.id) : pin(airport))}
        className="opacity-100"
      />
    </header>
  );
}
