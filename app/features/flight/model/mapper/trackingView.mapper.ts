import { type BriefingDocument, type BriefingPhase, DOCUMENT_PARAM } from "~/features/flight/model/briefingPhase.model";
import {
  findBriefingDocument,
  findBriefingPhase,
  retiredBriefingTab,
} from "~/features/flight/model/calculation/briefingPhase.calculation";
import { automaticTrackingView } from "~/features/flight/model/calculation/trackingView.calculation";
import type { FlightStatus } from "~/features/flight/model/flight.model";
import { type TrackingLocation, TrackingView } from "~/features/flight/model/trackingView.model";

export function resolveTrackingLocation(
  status: FlightStatus,
  viewSlug: string | undefined,
  tabSlug: string | undefined,
  documentParam: string | null = null,
): TrackingLocation {
  const view = Object.values(TrackingView).find((candidate) => candidate === viewSlug);

  if (view === TrackingView.Tracking || view === TrackingView.Debrief) {
    return { view, phase: null, document: findBriefingDocument(documentParam) };
  }

  if (view === TrackingView.Briefing) {
    const retired = retiredBriefingTab(tabSlug);

    return retired === null
      ? { view, phase: findBriefingPhase(tabSlug), document: findBriefingDocument(documentParam) }
      : { view, ...retired };
  }

  const retired = tabSlug === undefined ? retiredBriefingTab(viewSlug) : null;

  if (retired !== null) {
    return { view: TrackingView.Briefing, ...retired };
  }

  return { view: automaticTrackingView(status), phase: null, document: null };
}

export function trackFlightPath(
  flightId: string,
  view: TrackingView,
  phase: BriefingPhase | null = null,
  document: BriefingDocument | null = null,
): string {
  const path = `/track/${flightId}/${view}`;
  const withPhase = view === TrackingView.Briefing && phase !== null ? `${path}/${phase}` : path;

  return document === null ? withPhase : `${withPhase}?${DOCUMENT_PARAM}=${document}`;
}
