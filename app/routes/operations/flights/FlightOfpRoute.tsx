import type { Route } from ".react-router/types/app/routes/operations/flights/+types/FlightOfpRoute";
import React from "react";
import { FaArrowUpRightFromSquare } from "react-icons/fa6";
import { HiInformationCircle } from "react-icons/hi";
import { useLoaderData } from "react-router";
import type { FlightOfp } from "~/features/flight";
import { BriefingDocumentText } from "~/features/flight/components/Briefing/BriefingDocumentText";
import { ofpHtml, runwayAnalysisHtml } from "~/features/flight/model/mapper/simbriefDocument.mapper";
import { FlightService } from "~/features/flight/service";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";
import { Container } from "~/shared/ui/Layout/Container";
import { RawHtml } from "~/shared/ui/RawHtml";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  try {
    const ofp = await new FlightService().fetchOfpByFlightId(params.id);
    return { ofp };
  } catch {
    return { ofp: null };
  }
}

export default function FlightOfpRoute() {
  const { ofp } = useLoaderData<typeof clientLoader>();

  if (!ofp) {
    return (
      <div className="mt-3">
        <div className="flex items-center gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50/40 px-4 py-5 text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-400">
          <HiInformationCircle className="size-5 shrink-0 text-gray-500 dark:text-gray-400" />
          <span>No OFP is available for this flight.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 grid grid-cols-1 gap-3">
      <DocumentCard ofp={ofp} />
      <RunwayAnalysisCard ofp={ofp} />
    </div>
  );
}

type DocumentCardProps = {
  ofp: FlightOfp;
};

function DocumentCard({ ofp }: DocumentCardProps) {
  return (
    <Container padding="none" className="gap-0">
      <div className="h-1 bg-linear-to-r from-indigo-500 via-indigo-400 to-indigo-300 dark:from-indigo-600 dark:via-indigo-500 dark:to-indigo-400" />
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <FieldLabel>Operational Flight Plan</FieldLabel>
          {ofp.ofpDocumentUrl && (
            <a
              href={ofp.ofpDocumentUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Open PDF
              <FaArrowUpRightFromSquare size={11} />
            </a>
          )}
        </div>
        <OfpHtml html={ofpHtml(ofp.ofpContent)} />
      </div>
    </Container>
  );
}

type RunwayAnalysisCardProps = {
  ofp: FlightOfp;
};

function RunwayAnalysisCard({ ofp }: RunwayAnalysisCardProps) {
  return (
    <Container padding="none" className="gap-0">
      <div className="h-1 bg-linear-to-r from-indigo-500 via-indigo-400 to-indigo-300 dark:from-indigo-600 dark:via-indigo-500 dark:to-indigo-400" />
      <div className="flex flex-col gap-4 p-5">
        <FieldLabel>Runway Analysis</FieldLabel>
        <OfpHtml html={runwayAnalysisHtml(ofp.runwayAnalysis)} />
      </div>
    </Container>
  );
}

type OfpHtmlProps = {
  html: string;
};

function OfpHtml({ html }: OfpHtmlProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-950/60 [&_a]:text-indigo-500 [&_a:hover]:underline">
      <BriefingDocumentText>
        <RawHtml html={html} />
      </BriefingDocumentText>
    </div>
  );
}
