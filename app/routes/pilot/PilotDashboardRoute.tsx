import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import { useToast } from "~/app-state/useToast";
import { useAirportLayout } from "~/features/airport/hooks/useAirportLayout";
import type { Flight } from "~/features/flight";
import { CurrentFlightUnavailableBox } from "~/features/flight/components/Dashboard/Main/Box/CurrentFlightUnavailableBox";
import { DebugFlightListBox } from "~/features/flight/components/Dashboard/Main/Box/DebugFlightListBox";
import { NextScheduledFlightBoxLoader } from "~/features/flight/components/Dashboard/Main/Box/Loader/NextScheduledFlightBoxLoader";
import { RecentFlightsBoxLoader } from "~/features/flight/components/Dashboard/Main/Box/Loader/RecentFlightsBoxLoader";
import { NextScheduledFlightBox } from "~/features/flight/components/Dashboard/Main/Box/NextScheduledFlightBox";
import { NoCurrentFlightBox } from "~/features/flight/components/Dashboard/Main/Box/NoCurrentFlightBox";
import { RecentFlightsBox } from "~/features/flight/components/Dashboard/Main/Box/RecentFlightsBox";
import { CurrentFlightHero } from "~/features/flight/components/Dashboard/Main/Hero/CurrentFlightHero";
import { CurrentFlightHeroLoader } from "~/features/flight/components/Dashboard/Main/Hero/CurrentFlightHeroLoader";
import { CurrentLocationHero } from "~/features/flight/components/Dashboard/Main/Hero/CurrentLocationHero";
import { CurrentLocationHeroLoader } from "~/features/flight/components/Dashboard/Main/Hero/CurrentLocationHeroLoader";
import { UserHeader } from "~/features/flight/components/Dashboard/Main/UserHeader";
import { ImportSimbriefFlightModal } from "~/features/flight/components/Modal/ImportSimbriefFlightModal";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { useFlightNumber } from "~/features/flight/hooks/useFlightNumber";
import { useGroundStop } from "~/features/flight/hooks/useGroundStop";
import { useNextFlight } from "~/features/flight/hooks/useNextFlight";
import { useRecentFlights } from "~/features/flight/hooks/useRecentFlights";
import { PostcardsBox } from "~/features/postcard/components/Dashboard/PostcardsBox";
import { CurrentRotationBox } from "~/features/rotation/components/CurrentRotationBox";
import { CurrentRotationBoxLoader } from "~/features/rotation/components/CurrentRotationBoxLoader";
import { RecentActivityBox } from "~/features/stats/components/Dashboard/RecentActivityBox";
import { CurrentLocationBox } from "~/features/travel/components/CurrentLocationBox";
import { CurrentLocationBoxLoader } from "~/features/travel/components/CurrentLocationBoxLoader";
import type { SimbriefAccount } from "~/features/user";
import { ChangeSimbriefIdModal } from "~/features/user/components/ChangeSimbriefIdModal";
import { useSimbriefPlanPrefetch } from "~/features/user/hooks/useSimbriefPlanPrefetch";
import { useUserTravels } from "~/features/user/hooks/useUserTravels";
import { useAppEnvironment } from "~/shared/hooks/useAppEnvironment";
import { SHELL_BARS_QUERY, useMediaQuery } from "~/shared/hooks/useMediaQuery";
import { usePageTitle } from "~/shared/hooks/usePageTitle";

const DASHBOARD_COLUMN = "flex min-w-0 flex-col gap-3 [&>*:last-child]:flex-1";
const GREETING_IN_HERO_RISE =
  "mb-4 @max-[480px]:absolute @max-[480px]:left-0 @max-[480px]:top-0 @max-[480px]:mb-0 @max-[480px]:h-[108px] @max-[480px]:w-[calc(100%-188px)] @max-[480px]:justify-end @max-[480px]:pb-3 @min-[880px]:absolute @min-[880px]:left-0 @min-[880px]:top-0 @min-[880px]:mb-0 @min-[880px]:h-[calc(min(20cqw,120px)+8px)] @min-[880px]:w-[46%] @min-[880px]:justify-end @min-[880px]:pb-6";

type SimbriefModal = { kind: "connect" } | { kind: "import"; prefetchedPlan: Promise<SimbriefAccount> | null };

export default function PilotDashboardRoute() {
  const { user } = useAuth();
  const { isDebug } = useAppEnvironment();
  const currentFlightId = user?.currentFlightId ?? null;
  const { recentFlights, closedFlights, lastFlight, loading: loadingLast, failed: failedLast } = useRecentFlights();
  const {
    currentFlight,
    loading: loadingCurrent,
    failed: failedCurrent,
    refresh: refreshCurrentFlight,
  } = useCurrentFlight();
  const {
    currentLocation,
    latestTravel,
    loading: loadingTravels,
    failed: failedTravels,
    refresh: refreshTravels,
  } = useUserTravels();
  const {
    rotation,
    loadingRotation,
    nextFlight,
    loadingNextFlight: loadingNext,
    failedNextFlight: failedNext,
    refresh: refreshNextFlight,
  } = useNextFlight();
  const navigate = useNavigate();
  const columns = useMediaQuery(SHELL_BARS_QUERY);
  const { success } = useToast();
  const [simbriefModal, setSimbriefModal] = useState<SimbriefModal | null>(null);
  usePageTitle("Dashboard");
  useEffect(refreshNextFlight, [refreshNextFlight]);

  const simbriefUserId = user?.simbriefUserId ?? null;
  const simbriefPlan = useSimbriefPlanPrefetch(simbriefUserId);
  const simbriefImport =
    currentFlightId === null
      ? {
          hasSimbriefId: simbriefUserId !== null,
          open: () =>
            setSimbriefModal(
              simbriefUserId === null ? { kind: "connect" } : { kind: "import", prefetchedPlan: simbriefPlan.take() },
            ),
          prefetch: simbriefPlan.prefetch,
        }
      : null;

  const handleImported = async (flight: Flight) => {
    await refreshCurrentFlight();
    success(`${flight.flightNumber} imported. You’re checked in.`);
    navigate(`/track/${flight.id}`, { viewTransition: true });
  };

  const showLocation = !loadingCurrent && !currentFlight && !failedCurrent;
  const travelFlightNumber = useFlightNumber(showLocation ? (latestTravel?.flightId ?? null) : null);
  const { groundStop, loading: loadingGround } = useGroundStop(
    showLocation && !loadingLast ? currentLocation : null,
    latestTravel,
    lastFlight,
  );
  const layout = useAirportLayout(
    groundStop?.airport.id ?? null,
    groundStop?.arrivedOn?.arrivalParkingPositionId ?? null,
  );
  const settlingCurrentFlight = loadingCurrent || (showLocation && (loadingLast || loadingTravels || loadingGround));
  const nothingFlownYet = !loadingLast && !failedLast && recentFlights.length === 0;
  const heroRises = settlingCurrentFlight || currentFlight !== null || (!failedCurrent && groundStop !== null);

  const recentFlightsBox = loadingLast ? (
    <RecentFlightsBoxLoader />
  ) : (
    <RecentFlightsBox flights={recentFlights} failed={failedLast} />
  );
  const nextScheduledFlightBox =
    loadingNext || settlingCurrentFlight ? (
      <NextScheduledFlightBoxLoader />
    ) : (
      <NextScheduledFlightBox
        flight={nextFlight}
        failed={failedNext}
        departure={currentFlight?.destinationAirport ?? groundStop?.airport ?? null}
        simbriefImport={simbriefImport}
      />
    );
  const currentRotationBox = loadingRotation ? (
    <CurrentRotationBoxLoader />
  ) : (
    rotation && <CurrentRotationBox rotation={rotation} />
  );
  const currentLocationBox =
    showLocation &&
    !groundStop &&
    !settlingCurrentFlight &&
    (loadingTravels ? (
      <CurrentLocationBoxLoader />
    ) : (
      <CurrentLocationBox
        currentLocation={currentLocation}
        latestTravel={latestTravel}
        flightNumber={travelFlightNumber}
        failed={failedTravels}
        onTravelCreated={refreshTravels}
      />
    ));

  return (
    <>
      <div className="@container flex flex-col gap-3 pt-4 md:pt-0">
        <div className="relative">
          <UserHeader className={heroRises ? GREETING_IN_HERO_RISE : "mb-4"} />
          {settlingCurrentFlight ? (
            currentFlightId === null ? (
              <CurrentLocationHeroLoader />
            ) : (
              <CurrentFlightHeroLoader />
            )
          ) : currentFlight ? (
            <CurrentFlightHero flight={currentFlight} />
          ) : failedCurrent ? (
            <CurrentFlightUnavailableBox />
          ) : groundStop ? (
            <CurrentLocationHero
              groundStop={groundStop}
              layout={layout}
              latestTravel={latestTravel}
              travelFlightNumber={travelFlightNumber}
              onTravelCreated={refreshTravels}
            />
          ) : (
            <NoCurrentFlightBox />
          )}
        </div>
        {columns ? (
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            <div className={DASHBOARD_COLUMN}>
              {currentLocationBox}
              <PostcardsBox />
            </div>
            {!nothingFlownYet && <div className={DASHBOARD_COLUMN}>{recentFlightsBox}</div>}
            <div className={twMerge(DASHBOARD_COLUMN, nothingFlownYet && "xl:col-span-2")}>
              {nextScheduledFlightBox}
              {currentRotationBox}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {currentLocationBox}
            {nextScheduledFlightBox}
            {currentRotationBox}
            <PostcardsBox />
            {!nothingFlownYet && recentFlightsBox}
          </div>
        )}
        <RecentActivityBox
          flights={closedFlights}
          currentFlight={currentFlight}
          loadingFlights={loadingLast || loadingCurrent}
          failedFlights={failedLast}
        />
      </div>
      {isDebug && (
        <div className="pt-4">
          <DebugFlightListBox />
        </div>
      )}
      {simbriefModal?.kind === "connect" && (
        <ChangeSimbriefIdModal
          current={null}
          close={() => setSimbriefModal(null)}
          onSaved={(saved) => setSimbriefModal(saved === null ? null : { kind: "import", prefetchedPlan: null })}
        />
      )}
      {simbriefModal?.kind === "import" && simbriefUserId !== null && (
        <ImportSimbriefFlightModal
          simbriefUserId={simbriefUserId}
          prefetchedPlan={simbriefModal.prefetchedPlan}
          imported={handleImported}
          close={() => setSimbriefModal(null)}
        />
      )}
    </>
  );
}
