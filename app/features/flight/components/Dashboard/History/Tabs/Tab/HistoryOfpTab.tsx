import React from "react";
import { FaFileLines } from "react-icons/fa6";
import { BriefingDocumentText } from "~/features/flight/components/Briefing/BriefingDocumentText";
import { useFlightOfp } from "~/features/flight/hooks/useFlightOfp";
import { useHistoryFlight } from "~/features/flight/hooks/useHistoryFlight";
import { ofpHtml } from "~/features/flight/model/mapper/simbriefDocument.mapper";
import { Container } from "~/shared/ui/Layout/Container";
import { RawHtml } from "~/shared/ui/RawHtml";

export function HistoryOfpTab() {
  const { flight } = useHistoryFlight();
  const { ofp, loading } = useFlightOfp(flight?.id ?? null);

  if (!flight) return null;

  return (
    <Container padding="none" className="gap-0">
      <header className="flex items-center gap-2 border-b border-gray-100 px-5 py-3 text-indigo-600 dark:text-indigo-400 dark:border-gray-800">
        <FaFileLines size={13} />
        <span className="text-xs font-bold uppercase tracking-widest">Operational flight plan</span>
      </header>
      <div className="max-h-[40rem] overflow-y-auto p-5">
        {loading && <p className="text-sm text-gray-500 dark:text-gray-400">Loading OFP…</p>}
        {!loading && !ofp && <p className="text-sm text-gray-500 dark:text-gray-400">No OFP available.</p>}
        {ofp && (
          <BriefingDocumentText>
            <RawHtml html={ofpHtml(ofp.ofpContent)} />
          </BriefingDocumentText>
        )}
      </div>
    </Container>
  );
}
