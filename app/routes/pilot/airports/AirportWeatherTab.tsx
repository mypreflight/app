import { AirportWeatherNow } from "~/features/airport/components/Briefing/AirportWeatherNow";
import { useAirportPreview } from "~/features/airport/components/Library/airportPreviewContext";

export default function AirportWeatherTab() {
  const { weather } = useAirportPreview();

  return <AirportWeatherNow weather={weather} />;
}
