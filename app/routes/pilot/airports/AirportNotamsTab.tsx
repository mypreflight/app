import { AirportNotamsBrief } from "~/features/airport/components/Briefing/AirportNotamsBrief";
import { useAirportPreview } from "~/features/airport/components/Library/airportPreviewContext";
import { NoFilterMatchesState } from "~/shared/ui/Filter/NoFilterMatchesState";

export default function AirportNotamsTab() {
  const { airport, notams, isFiltered, clearFilter } = useAirportPreview();

  if (isFiltered && notams?.length === 0) {
    return <NoFilterMatchesState subject="NOTAMs" onClear={clearFilter} />;
  }

  return <AirportNotamsBrief icaoCode={airport.icaoCode} notams={{ status: "ready", notams }} />;
}
