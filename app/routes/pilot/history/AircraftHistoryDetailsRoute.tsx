import React from "react";
import { LuPlane } from "react-icons/lu";
import { Link, useParams } from "react-router";
import { AircraftBaseAirportSummaryCard } from "~/features/aircraft/components/AircraftDetails/AircraftBaseAirportSummaryCard";
import { AircraftSpecStrip } from "~/features/aircraft/components/AircraftDetails/AircraftSpecStrip";
import { AircraftStatusSummaryCard } from "~/features/aircraft/components/AircraftDetails/AircraftStatusSummaryCard";
import { AircraftTechnicalStatusCard } from "~/features/aircraft/components/AircraftDetails/AircraftTechnicalStatusCard";
import { AircraftHistoryFlights } from "~/features/aircraft/components/History/AircraftHistoryFlights";
import { AircraftHistoryHero } from "~/features/aircraft/components/History/AircraftHistoryHero";
import { AircraftHistoryHeroLoader } from "~/features/aircraft/components/History/AircraftHistoryHeroLoader";
import { AircraftHistoryLoadFailed } from "~/features/aircraft/components/History/AircraftHistoryLoadFailed";
import { AircraftRoutesGlobe } from "~/features/aircraft/components/History/AircraftRoutesGlobe";
import { useAircraftHistory } from "~/features/aircraft/hooks/useAircraftHistory";
import { useFlownAircraftDetails } from "~/features/aircraft/hooks/useFlownAircraftDetails";
import { AircraftHoldPanel } from "~/features/cargo-hold/components/HoldDiagram/AircraftHoldPanel";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { Container } from "~/shared/ui/Layout/Container";
import { EmptyState } from "~/shared/ui/Layout/EmptyState";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

const CARD_SKELETON = "h-40 animate-pulse rounded-2xl bg-gray-200 motion-reduce:animate-none dark:bg-gray-800";

export default function AircraftHistoryDetailsRoute() {
  const { id = null } = useParams();
  const history = useAircraftHistory();
  const entry = history.entries.find((candidate) => candidate.id === id) ?? null;
  const details = useFlownAircraftDetails(entry?.operator.id ?? null, entry?.id ?? null);
  const missing = history.status === "ready" && entry === null;

  usePageTitle(entry ? `Aircraft ${entry.registration}` : "Aircraft");

  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader
        crumbs={[
          { label: "Aircraft history", to: "/aircraft-history" },
          entry ? { label: entry.registration, mono: true } : { label: "Aircraft" },
        ]}
      />

      {history.status === "loading" && <AircraftHistoryHeroLoader />}

      {history.status === "failed" && (
        <AircraftHistoryLoadFailed title="This aircraft could not be loaded" onRetry={history.retry} />
      )}

      {missing && (
        <div className="rounded-2xl border border-gray-200 bg-white py-7 dark:border-gray-800 dark:bg-gray-900">
          <EmptyState
            icon={LuPlane}
            title="This aircraft isn’t in your history"
            description="Only the aircraft you’ve checked in on have a page here."
            action={
              <Link
                to="/aircraft-history"
                viewTransition
                className="text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300"
              >
                See your aircraft history
              </Link>
            }
          />
        </div>
      )}

      {entry && (
        <>
          <AircraftHistoryHero entry={entry} />

          {details.aircraft && (
            <Container padding="spacious">
              <AircraftSpecStrip aircraft={details.aircraft} />
            </Container>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <AircraftHistoryFlights entry={entry} />
            <AircraftRoutesGlobe routes={entry.routes} />
          </div>

          {details.status === "loading" && (
            <div aria-hidden={true} className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <div className={CARD_SKELETON} />
              <div className={CARD_SKELETON} />
              <div className={CARD_SKELETON} />
            </div>
          )}

          {details.status === "failed" && (
            <AircraftHistoryLoadFailed
              title={`${entry.registration}’s base, status and hold could not be loaded`}
              onRetry={details.retry}
            />
          )}

          {details.aircraft && (
            <>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <AircraftBaseAirportSummaryCard airport={details.baseAirport} />
                <AircraftStatusSummaryCard aircraft={details.aircraft} lastAirport={details.lastAirport} />
                <AircraftTechnicalStatusCard etopsThresholdMinutes={details.aircraft.etopsThresholdMinutes} />
              </div>
              <AircraftHoldPanel
                airframeType={details.aircraft.airframe.type}
                holdVariant={details.aircraft.holdVariant}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
