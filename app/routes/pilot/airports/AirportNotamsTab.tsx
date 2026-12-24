import { AirportNotamsBrief } from "~/features/airport/components/Briefing/AirportNotamsBrief";
import { useAirportPreview } from "~/features/airport/components/Library/airportPreviewContext";
import { useAskedId } from "~/features/airport/components/Library/useAskedId";
import { NoFilterMatchesState } from "~/shared/ui/Filter/NoFilterMatchesState";

export default function AirportNotamsTab() {
  const { airport, notams, notamClosures, isFiltered, clearFilter } = useAirportPreview();
  const asked = useAskedId();

  if (isFiltered && notams?.length === 0) {
    return <NoFilterMatchesState subject="NOTAMs" onClear={clearFilter} />;
  }

  return (
    <AirportNotamsBrief
      icaoCode={airport.icaoCode}
      notams={{ status: "ready", notams }}
      closures={notamClosures}
      asked={asked === null ? null : { notamId: asked.id, key: asked.key }}
    />
  );
}
