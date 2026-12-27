import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { mayMoveView } from "~/features/flight/components/Dashboard/Tracking/pilotAttention";
import { DOCUMENT_PARAM } from "~/features/flight/model/briefingDocument.model";
import { hasFlightEnded } from "~/features/flight/model/calculation/flight.calculation";
import {
  currentTrackingView,
  offeredTrackingViews,
} from "~/features/flight/model/calculation/trackingView.calculation";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { HistoryView } from "~/features/flight/model/historyView.model";
import { historyFlightPath } from "~/features/flight/model/mapper/historyView.mapper";
import {
  findTrackingView,
  resolveTrackingLocation,
  trackFlightPath,
} from "~/features/flight/model/mapper/trackingView.mapper";
import {
  NO_ROUTE_MILESTONES,
  type RouteMilestones,
  type TrackingLocation,
  TrackingView,
} from "~/features/flight/model/trackingView.model";

export type TrackingViewState = TrackingLocation & {
  /** The view the flight is in now, whichever one is open. */
  current: TrackingView;
  offered: TrackingView[];
  pathTo: (view: TrackingView) => string;
};

type AdvancingViewState = TrackingViewState & {
  /** The view the flight moved to while the pilot was busy with this one. */
  ready: TrackingView | null;
  openReady: () => void;
  stay: () => void;
};

type Options = {
  flight: Flight;
  viewSlug: string | undefined;
  tabSlug: string | undefined;
  /** Null until the planned route has been read. */
  milestones: RouteMilestones | null;
  readsDebrief: boolean;
  now: Date;
  /** Starts the page's own movement into the next view and says whether it did. */
  onAdvance: (from: TrackingView, to: TrackingView) => boolean;
};

/** Sent by a link that means the flight itself: the page then opens on the view the flight is in. */
export const FOLLOWS_FLIGHT = { followsFlight: true };

function canonicalPath(flight: Flight, location: TrackingLocation, current: TrackingView): string {
  if (!hasFlightEnded(flight.status)) {
    return trackFlightPath(flight.id, location.view, location.document);
  }

  // The pilot closes the flight on Taxi in, and the debrief is what comes after it.
  const opensDebrief =
    location.view === TrackingView.Debrief ||
    (location.view === TrackingView.TaxiIn && current === TrackingView.Debrief);

  return historyFlightPath(flight.id, opensDebrief ? HistoryView.Debrief : HistoryView.History);
}

export function useTrackingView({
  flight,
  viewSlug,
  tabSlug,
  milestones,
  readsDebrief,
  now,
  onAdvance,
}: Options): AdvancingViewState | null {
  const navigate = useNavigate();
  const { pathname, search, state } = useLocation();
  const [ready, setReady] = useState<TrackingView | null>(null);
  const followsFlight = (state as Partial<typeof FOLLOWS_FLIGHT> | null)?.followsFlight === true;
  const previous = useRef<TrackingView | null>(null);
  const latestAdvance = useRef(onAdvance);

  const documentParam = new URLSearchParams(search).get(DOCUMENT_PARAM);
  // In the air the view depends on the route, so nothing moves before it has been read.
  const isCurrentKnown = milestones !== null || flight.status !== FlightStatus.InCruise;
  const known = milestones ?? NO_ROUTE_MILESTONES;
  const current = currentTrackingView(flight.status, known, readsDebrief, now);
  const isOceanicOffered = milestones === null || milestones.hasOceanicSector;
  const canResolve = isCurrentKnown || findTrackingView(viewSlug) !== null;
  const location = canResolve
    ? resolveTrackingLocation(viewSlug, tabSlug, documentParam, current, isOceanicOffered)
    : null;
  const target = location === null ? null : canonicalPath(flight, location, current);
  const address = documentParam === null ? pathname : `${pathname}?${DOCUMENT_PARAM}=${documentParam}`;
  const shown = location?.view ?? null;

  if (ready !== null && (ready === shown || ready !== current)) {
    setReady(null);
  }

  const advance = (from: TrackingView, to: TrackingView) => {
    const movesItself = latestAdvance.current(from, to);
    void navigate(trackFlightPath(flight.id, to), { viewTransition: !movesItself });
  };
  const latestMove = useRef(advance);

  useEffect(() => {
    latestAdvance.current = onAdvance;
    latestMove.current = advance;
  });

  useEffect(() => {
    if (target !== null && target !== address) {
      void navigate(target, { replace: true, state });
    }
  }, [target, address, navigate, state]);

  useEffect(() => {
    if (!isCurrentKnown || shown === null) return;

    const before = previous.current;
    const isOpening = before === null;
    previous.current = current;

    if (before === current || shown === current || (isOpening && !followsFlight)) return;

    if (isOpening || mayMoveView()) {
      latestMove.current(shown, current);
    } else {
      setReady(current);
    }
  }, [isCurrentKnown, current, shown, followsFlight]);

  if (location === null) {
    return null;
  }

  return {
    ...location,
    current,
    offered: offeredTrackingViews(known.hasOceanicSector || location.view === TrackingView.Oceanic),
    pathTo: (view) => trackFlightPath(flight.id, view),
    ready,
    openReady: () => {
      if (ready !== null) advance(location.view, ready);
    },
    stay: () => setReady(null),
  };
}

export function useCurrentTrackingView(): TrackingView {
  const { view } = useParams();

  return findTrackingView(view) ?? TrackingView.Preflight;
}
