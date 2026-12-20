import React from "react";
import {
  LuGlobe,
  LuHouse,
  LuImages,
  LuInbox,
  LuLayers,
  LuNavigation,
  LuNotebookTabs,
  LuPlane,
  LuPlaneTakeoff,
  LuTowerControl,
} from "react-icons/lu";
import { useLocation } from "react-router";
import { ShellSlot, useShellSlotTarget } from "~/app-state/useShellSlots";
import { usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import { usePendingChangeRequestCount } from "~/features/change-request/hooks/usePendingChangeRequests";
import { usePendingDelayCount } from "~/features/delay/hooks/usePendingDelays";
import { FlightTabKind, useFlightTab } from "~/features/flight/hooks/useFlightTab";
import { usePostcards } from "~/features/postcard/hooks/usePostcards";
import {
  AIRPORTS_LIBRARY,
  CATALOGUE,
  CENSUS,
  CURRENT_FLIGHTS,
  dataChanges,
  delayReviews,
  FINISHED_FLIGHTS,
  FLIGHT_PLANS,
  isWithin,
  LOGBOOK,
  type MenuLink,
} from "~/shared/ui/SideMenu/menuLinks";
import type { MenuPlace } from "~/shared/ui/SideMenu/SideMenu";
import { SideMenuGroup } from "~/shared/ui/SideMenu/SideMenuGroup";
import { SideMenuLinks } from "~/shared/ui/SideMenu/SideMenuLinks";
import { SideMenuRow } from "~/shared/ui/SideMenu/SideMenuRow";

const TRACK = "/track";
const NO_FLIGHT = "No current or next flight";

function FlightPanel() {
  return <div ref={useShellSlotTarget(ShellSlot.MenuPanel)} className="flex flex-col gap-4" />;
}

function AirportsPanel() {
  const { pathname } = useLocation();
  const { pinned } = usePinnedAirports();
  const openPin = pinned.find(({ id }) => isWithin(pathname, `${AIRPORTS_LIBRARY.href}/${id}`));

  return (
    <>
      <SideMenuGroup>
        <SideMenuRow
          label={AIRPORTS_LIBRARY.label}
          to={AIRPORTS_LIBRARY.href}
          icon={AIRPORTS_LIBRARY.icon}
          isCurrent={openPin === undefined && isWithin(pathname, AIRPORTS_LIBRARY.href)}
          replace={true}
        />
      </SideMenuGroup>
      <SideMenuGroup label="Pinned">
        {pinned.map((airport) => (
          <SideMenuRow
            key={airport.id}
            code={airport.iataCode}
            label={airport.name}
            to={`${AIRPORTS_LIBRARY.href}/${airport.id}`}
            isCurrent={airport === openPin}
            replace={true}
          />
        ))}
      </SideMenuGroup>
    </>
  );
}

export function useCabinCrewPlaces(): MenuPlace[] {
  const { pathname } = useLocation();
  const flight = useFlightTab();
  const { pinned } = usePinnedAirports();
  const { waiting } = usePostcards();
  const isTracking = isWithin(pathname, TRACK);
  const trackedId = isTracking ? (pathname.split("/")[2] ?? null) : null;
  const flightPath = flight.flightId === null ? (isTracking ? pathname : null) : `${TRACK}/${flight.flightId}`;

  return [
    {
      key: "home",
      label: "Home",
      title: "Home",
      icon: LuHouse,
      to: "/",
      isCurrent: pathname === "/",
      panel: null,
    },
    {
      key: "flight",
      label: flight.flightNumber ?? "Flight",
      title: flight.flightNumber !== null && trackedId === flight.flightId ? flight.flightNumber : "Flight",
      mono: flight.flightNumber !== null,
      icon: flight.kind === FlightTabKind.Current ? LuNavigation : LuPlane,
      to: flightPath,
      unavailableReason: flight.kind === FlightTabKind.None ? NO_FLIGHT : undefined,
      isCurrent: isTracking,
      panel: <FlightPanel />,
    },
    {
      key: "airports",
      label: "Airports",
      title: "Airports",
      icon: LuTowerControl,
      to: AIRPORTS_LIBRARY.href,
      isCurrent: isWithin(pathname, AIRPORTS_LIBRARY.href),
      panel: pinned.length === 0 ? null : <AirportsPanel />,
    },
    {
      key: "logbook",
      label: "Logbook",
      title: "Logbook",
      icon: LuNotebookTabs,
      to: LOGBOOK[0].href,
      isCurrent: LOGBOOK.some(({ href }) => isWithin(pathname, href)),
      panel: <SideMenuLinks links={LOGBOOK} />,
    },
    {
      key: "postcards",
      label: "Postcards",
      title: "Postcards",
      icon: LuImages,
      to: "/my-postcards",
      isCurrent: isWithin(pathname, "/my-postcards"),
      badge: waiting.length,
      panel: null,
    },
  ];
}

export function useOperationsPlaces(): MenuPlace[] {
  const { pathname } = useLocation();
  const pendingDelays = usePendingDelayCount();
  const pendingDataChanges = usePendingChangeRequestCount();
  const flights = [FLIGHT_PLANS, CURRENT_FLIGHTS, FINISHED_FLIGHTS];
  const reviews = [delayReviews(pendingDelays), dataChanges(pendingDataChanges)];
  const within = (links: MenuLink[]) => links.some(({ href }) => isWithin(pathname, href));

  return [
    {
      key: "flights",
      label: "Flights",
      title: "Flights",
      icon: LuPlaneTakeoff,
      to: FLIGHT_PLANS.href,
      isCurrent: within(flights),
      panel: <SideMenuLinks links={flights} />,
    },
    {
      key: "reviews",
      label: "Reviews",
      title: "Reviews",
      icon: LuInbox,
      to: reviews[0].href,
      isCurrent: within(reviews),
      badge: pendingDelays + pendingDataChanges,
      panel: <SideMenuLinks links={reviews} />,
    },
    {
      key: "census",
      label: "Census",
      title: "Census",
      icon: LuGlobe,
      to: CENSUS[0].href,
      isCurrent: within(CENSUS),
      panel: <SideMenuLinks links={CENSUS} />,
    },
    {
      key: "catalogue",
      label: "Catalogue",
      title: "Catalogue",
      icon: LuLayers,
      to: CATALOGUE[0].href,
      isCurrent: within(CATALOGUE),
      panel: <SideMenuLinks links={CATALOGUE} />,
    },
  ];
}

export function useAdminPlaces(): MenuPlace[] {
  const { pathname } = useLocation();
  const review = dataChanges(usePendingChangeRequestCount());

  return [
    {
      key: "reviews",
      label: "Reviews",
      title: "Reviews",
      icon: LuInbox,
      to: review.href,
      isCurrent: isWithin(pathname, review.href),
      badge: review.badge,
      panel: null,
    },
  ];
}
