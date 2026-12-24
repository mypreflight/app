import { AirportAtisNow } from "~/features/airport/components/Briefing/AirportAtisNow";
import { useAirportPreview } from "~/features/airport/components/Library/airportPreviewContext";
import { useAskedId } from "~/features/airport/components/Library/useAskedId";

export default function AirportAtisTab() {
  const { weather, atis, runways, notamClosures } = useAirportPreview();
  const asked = useAskedId();

  return (
    <AirportAtisNow
      weather={weather}
      choice={atis}
      runways={runways}
      ownRunway={null}
      notams={notamClosures}
      asked={asked === null ? null : { reportId: asked.id, key: asked.key }}
    />
  );
}
