import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";
import type { BriefingDocumentEntry } from "~/features/flight/components/Briefing/BriefingDocumentLink";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import type { TrackingViewState } from "~/features/flight/hooks/useTrackingView";
import { BriefingDocument, NO_PASSENGERS, SIMBRIEF_ONLY } from "~/features/flight/model/briefingPhase.model";
import { findSpecialServiceRequest } from "~/features/flight/model/calculation/passengerInformation.calculation";
import { FlightServiceType, FlightSource, type SpecialServiceRequest } from "~/features/flight/model/flight.model";
import { occupantsLabel } from "~/features/flight/model/mapper/occupants.mapper";
import { trackFlightPath } from "~/features/flight/model/mapper/trackingView.mapper";

const REQUEST_PARAM = "request";

export type FlightDocumentGroups = {
  plan: BriefingDocumentEntry[];
  onBoard: BriefingDocumentEntry[];
  records: BriefingDocumentEntry[];
};

const NO_GROUPS: FlightDocumentGroups = { plan: [], onBoard: [], records: [] };

export type FlightDocuments = {
  groups: FlightDocumentGroups;
  documentHref: (document: BriefingDocument, request?: SpecialServiceRequest | null) => string;
  entry: (document: BriefingDocument, label: string, unavailableReason?: string) => BriefingDocumentEntry;
  closeDocument: () => void;
  pilRequest: SpecialServiceRequest | null;
  changePilRequest: (request: SpecialServiceRequest | null) => void;
};

export function useFlightDocuments({ view, phase }: TrackingViewState): FlightDocuments {
  const { flight, emergencies, diversion } = useTrackedFlight();
  const navigate = useNavigate();
  const location = useLocation();

  const flightId = flight?.id ?? "";
  const openedHere = (location.state as { openedFromBriefing?: boolean } | null)?.openedFromBriefing === true;

  const documentHref = useCallback(
    (document: BriefingDocument, request: SpecialServiceRequest | null = null) => {
      const path = trackFlightPath(flightId, view, phase, document);

      return request === null ? path : `${path}&${REQUEST_PARAM}=${request}`;
    },
    [flightId, view, phase],
  );

  const entry = useCallback(
    (document: BriefingDocument, label: string, unavailableReason?: string): BriefingDocumentEntry => ({
      document,
      label,
      href: unavailableReason === undefined ? documentHref(document) : null,
      unavailableReason,
    }),
    [documentHref],
  );

  const closeDocument = useCallback(() => {
    if (openedHere) {
      navigate(-1);
      return;
    }

    navigate(trackFlightPath(flightId, view, phase), { replace: true });
  }, [openedHere, navigate, flightId, view, phase]);

  const changePilRequest = useCallback(
    (request: SpecialServiceRequest | null) =>
      navigate(documentHref(BriefingDocument.Pil, request), { replace: true, state: location.state }),
    [navigate, documentHref, location.state],
  );

  const simbrief = flight?.source === FlightSource.SimBrief;
  const passengers = flight?.serviceType === FlightServiceType.Passenger;
  const hasAbnormalRecord = emergencies.length > 0 || diversion !== null;
  const groups: FlightDocumentGroups =
    flight === null
      ? NO_GROUPS
      : {
          plan: [
            entry(BriefingDocument.Ofp, "OFP", simbrief ? undefined : SIMBRIEF_ONLY),
            entry(BriefingDocument.NavLog, "Nav log", simbrief ? undefined : SIMBRIEF_ONLY),
            entry(BriefingDocument.RunwayAnalysis, "Runway analysis", simbrief ? undefined : SIMBRIEF_ONLY),
            entry(BriefingDocument.Notoc, "NOTOC"),
          ],
          onBoard: [
            entry(BriefingDocument.Crew, "Crew"),
            entry(BriefingDocument.Pil, occupantsLabel(flight.serviceType), passengers ? undefined : NO_PASSENGERS),
            entry(BriefingDocument.Cargo, "Cargo"),
            entry(BriefingDocument.Fuel, "Fuel"),
          ],
          records: [
            entry(BriefingDocument.Timesheet, "Timesheet"),
            entry(BriefingDocument.Activity, "Activity log"),
            entry(BriefingDocument.Delay, "Delay report"),
            ...(hasAbnormalRecord ? [entry(BriefingDocument.Emergencies, "Emergencies and diversions")] : []),
          ],
        };

  return {
    groups,
    documentHref,
    entry,
    closeDocument,
    pilRequest: findSpecialServiceRequest(new URLSearchParams(location.search).get(REQUEST_PARAM)),
    changePilRequest,
  };
}
