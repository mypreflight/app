import React from "react";
import { BriefingDocumentText } from "~/features/flight/components/Briefing/BriefingDocumentText";
import { useFlightOfp } from "~/features/flight/hooks/useFlightOfp";
import { useHistoryFlight } from "~/features/flight/hooks/useHistoryFlight";
import { runwayAnalysisHtml } from "~/features/flight/model/mapper/simbriefDocument.mapper";
import { Container } from "~/shared/ui/Layout/Container";
import { RawHtml } from "~/shared/ui/RawHtml";

export function HistoryRunwayAnalysisTab() {
  const { flight } = useHistoryFlight();
  const { ofp, loading } = useFlightOfp(flight?.id ?? null);

  if (!flight) return null;

  return (
    <Container>
      {loading && <p className="text-sm text-gray-500 dark:text-gray-400">Loading runway analysis…</p>}
      {!loading && !ofp?.runwayAnalysis && (
        <p className="text-sm text-gray-500 dark:text-gray-400">No runway analysis was filed for this flight.</p>
      )}
      {ofp?.runwayAnalysis && (
        <div className="max-h-186 overflow-y-auto">
          <BriefingDocumentText>
            <RawHtml html={runwayAnalysisHtml(ofp.runwayAnalysis)} />
          </BriefingDocumentText>
        </div>
      )}
    </Container>
  );
}
