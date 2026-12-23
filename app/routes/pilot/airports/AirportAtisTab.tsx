import { AirportAtisNow } from "~/features/airport/components/Briefing/AirportAtisNow";
import { useAirportPreview } from "~/features/airport/components/Library/airportPreviewContext";

export default function AirportAtisTab() {
  const { weather, runways } = useAirportPreview();

  return <AirportAtisNow weather={weather} runways={runways} ownRunway={null} />;
}
