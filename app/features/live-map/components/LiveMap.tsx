import { useMemo, useState } from "react";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { LiveMapStage } from "~/features/live-map/components/LiveMapStage";
import { useAirportLayouts } from "~/features/live-map/hooks/useAirportLayouts";
import { useAirportMarkers } from "~/features/live-map/hooks/useAirportMarkers";
import { useAirportOutlines } from "~/features/live-map/hooks/useAirportOutlines";
import { useLiveFeed } from "~/features/live-map/hooks/useLiveFeed";
import { useLiveFlightDetail } from "~/features/live-map/hooks/useLiveFlightDetail";
import { useRecentFlights } from "~/features/live-map/hooks/useRecentFlights";
import { LiveFeedState, type RecentFlight } from "~/features/live-map/model/liveMap.model";
import { toLiveFeed, toRecentFlights } from "~/features/live-map/model/mapper/liveFlight.mapper";

const NO_AIRPORTS: AirportMarker[] = [];
const NO_RECENT_FLIGHTS: RecentFlight[] = [];
const NO_AIRPORT_IDS: string[] = [];

export function LiveMap() {
  const { feed: answer, state } = useLiveFeed();
  const airports = useAirportMarkers();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [outlineIds, setOutlineIds] = useState<string[]>(NO_AIRPORT_IDS);
  const airportOutlines = useAirportOutlines(outlineIds);
  const { layouts: airportLayouts, show: showAirportLayout, hide: hideAirportLayout } = useAirportLayouts();
  const feed = useMemo(
    () => (answer === null || airports === null ? null : toLiveFeed(answer, airports)),
    [answer, airports],
  );
  const recentAnswer = useRecentFlights(answer !== null && answer.flights.length === 0);
  const recentFlights = useMemo(
    () => (recentAnswer === null || airports === null ? NO_RECENT_FLIGHTS : toRecentFlights(recentAnswer, airports)),
    [recentAnswer, airports],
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
        recentFlights={recentFlights}
        airportOutlines={airportOutlines}
        airportLayouts={airportLayouts}
        onSelectedFlightChange={setSelectedId}
        onOutlinesWanted={setOutlineIds}
        onShowAirportLayout={showAirportLayout}
        onHideAirportLayout={hideAirportLayout}
      />
    </div>
  );
}
