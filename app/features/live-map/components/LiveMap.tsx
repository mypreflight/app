import { useMemo, useState } from "react";
import { LiveMapStage } from "~/features/live-map/components/LiveMapStage";
import { useAirportMarkers } from "~/features/live-map/hooks/useAirportMarkers";
import { useLiveFeed } from "~/features/live-map/hooks/useLiveFeed";
import { useLiveFlightDetail } from "~/features/live-map/hooks/useLiveFlightDetail";
import { type AirportMarker, LiveFeedState } from "~/features/live-map/model/liveMap.model";
import { toLiveFeed } from "~/features/live-map/model/mapper/liveFlight.mapper";

const NO_AIRPORTS: AirportMarker[] = [];

export function LiveMap() {
  const { feed: answer, state } = useLiveFeed();
  const airports = useAirportMarkers();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const feed = useMemo(
    () => (answer === null || airports === null ? null : toLiveFeed(answer, airports)),
    [answer, airports],
  );
  const isLive = selectedId !== null && (answer?.flights.some((flight) => flight.id === selectedId) ?? false);
  const detail = useLiveFlightDetail(selectedId, isLive);
  const shownState = feed === null && state === LiveFeedState.Ready ? LiveFeedState.Loading : state;

  return (
    <div className="h-dvh-safe w-full">
      <LiveMapStage
        feed={feed}
        state={shownState}
        airports={airports ?? NO_AIRPORTS}
        detail={detail}
        onSelectedFlightChange={setSelectedId}
      />
    </div>
  );
}
