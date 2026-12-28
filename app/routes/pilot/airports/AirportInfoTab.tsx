import { AirportInfo } from "~/features/airport/components/Info/AirportInfo";
import { useAirportPreview } from "~/features/airport/components/Library/airportPreviewContext";

export default function AirportInfoTab() {
  const { airport } = useAirportPreview();

  return <AirportInfo airport={airport} />;
}
