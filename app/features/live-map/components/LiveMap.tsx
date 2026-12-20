import { LiveMapStage } from "~/features/live-map/components/LiveMapStage";
import { useAirportMarkers } from "~/features/live-map/hooks/useAirportMarkers";
import { useLiveFeed } from "~/features/live-map/hooks/useLiveFeed";

export function LiveMap() {
  const { feed, state } = useLiveFeed();
  const airports = useAirportMarkers();

  return (
    <div className="h-dvh-safe w-full">
      <LiveMapStage feed={feed} state={state} airports={airports} />
    </div>
  );
}
