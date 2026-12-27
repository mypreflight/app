import { BriefingDocument, DOCUMENT_PARAM } from "~/features/flight/model/briefingDocument.model";
import { findBriefingDocument } from "~/features/flight/model/mapper/briefingDocument.mapper";
import { type TrackingLocation, TrackingView } from "~/features/flight/model/trackingView.model";

type RetiredLocation = {
  view: TrackingView | null;
  document: BriefingDocument | null;
};

const VIEW_LABELS: Record<TrackingView, string> = {
  [TrackingView.Preflight]: "Preflight",
  [TrackingView.TaxiOut]: "Taxi out",
  [TrackingView.Cruise]: "In cruise",
  [TrackingView.Oceanic]: "Oceanic",
  [TrackingView.Approach]: "Approach",
  [TrackingView.TaxiIn]: "Taxi in",
  [TrackingView.Debrief]: "Flight debrief",
};

const RETIRED_TABS: Record<string, RetiredLocation> = {
  arrival: { view: TrackingView.Approach, document: null },
  "en-route": { view: TrackingView.Oceanic, document: null },
  "fuel-and-crew": { view: TrackingView.Preflight, document: null },
  overview: { view: null, document: null },
  route: { view: TrackingView.Oceanic, document: null },
  passengers: { view: null, document: BriefingDocument.Pil },
  cargo: { view: null, document: BriefingDocument.Cargo },
  progress: { view: null, document: BriefingDocument.Timesheet },
  ofp: { view: null, document: BriefingDocument.Ofp },
  "runway-analysis": { view: null, document: BriefingDocument.RunwayAnalysis },
  emergencies: { view: null, document: BriefingDocument.Emergencies },
  delays: { view: null, document: BriefingDocument.Delay },
};

export function trackingViewLabel(view: TrackingView): string {
  return VIEW_LABELS[view];
}

export function findTrackingView(slug: string | undefined): TrackingView | null {
  return Object.values(TrackingView).find((view) => view === slug) ?? null;
}

function retiredLocation(viewSlug: string | undefined, tabSlug: string | undefined): RetiredLocation | null {
  const isTab = viewSlug === "briefing";
  const slug = isTab ? tabSlug : viewSlug;

  if (isTab && findTrackingView(slug) !== null) {
    return { view: findTrackingView(slug), document: null };
  }

  return slug === undefined ? null : (RETIRED_TABS[slug] ?? null);
}

/** Addresses from before the seven views (`briefing/…`, `tracking`) still open what they used to name. */
export function resolveTrackingLocation(
  viewSlug: string | undefined,
  tabSlug: string | undefined,
  documentParam: string | null,
  current: TrackingView,
  isOceanicOffered: boolean,
): TrackingLocation {
  const retired = findTrackingView(viewSlug) === null ? retiredLocation(viewSlug, tabSlug) : null;
  const asked = findTrackingView(viewSlug) ?? retired?.view ?? current;

  return {
    view: asked === TrackingView.Oceanic && !isOceanicOffered ? TrackingView.Cruise : asked,
    document: retired?.document ?? findBriefingDocument(documentParam),
  };
}

export function trackFlightPath(
  flightId: string,
  view: TrackingView,
  document: BriefingDocument | null = null,
): string {
  const path = `/track/${flightId}/${view}`;

  return document === null ? path : `${path}?${DOCUMENT_PARAM}=${document}`;
}
