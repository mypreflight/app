import type React from "react";
import {
  LuChartColumn,
  LuClock,
  LuFileClock,
  LuFileDiff,
  LuHouse,
  LuPlane,
  LuPlaneTakeoff,
  LuTowerControl,
  LuUser,
} from "react-icons/lu";
import { useLocation } from "react-router";
import { useAuth } from "~/app-state/useAuth";
import { usePendingChangeRequestCount } from "~/features/change-request/hooks/usePendingChangeRequests";
import { usePendingDelayCount } from "~/features/delay/hooks/usePendingDelays";
import { FlightTabKind, useFlightTab } from "~/features/flight/hooks/useFlightTab";
import { UserRole } from "~/features/user";
import { useInstalledApp } from "~/shared/hooks/useInstalledApp";
import { BottomNavRaisedTab, type RaisedTabTone } from "~/shared/ui/BottomNav/BottomNavRaisedTab";
import { BottomNavTab } from "~/shared/ui/BottomNav/BottomNavTab";

type Tab = {
  label: string;
  icon: React.ComponentProps<typeof BottomNavTab>["icon"];
  to: string | null;
  isActive: boolean;
  badge?: number;
  raised?: RaisedTabTone;
};

function usePilotFlightTab(path: string): Tab {
  const { kind, flightId } = useFlightTab();

  if (kind === FlightTabKind.Current) {
    return {
      label: "Tracking",
      icon: LuPlane,
      to: `/track/${flightId}`,
      isActive: path.startsWith("/track"),
      raised: "filled",
    };
  }

  if (kind === FlightTabKind.Next) {
    return {
      label: "Next flight",
      icon: LuPlane,
      to: `/track/${flightId}`,
      isActive: path.startsWith(`/track/${flightId}`),
      raised: "outline",
    };
  }

  return {
    label: kind === FlightTabKind.Loading ? "Next flight" : "No flight",
    icon: LuPlane,
    to: null,
    isActive: false,
  };
}

function usePilotTabs(path: string): Tab[] {
  const flightTab = usePilotFlightTab(path);

  return [
    {
      label: "Home",
      icon: LuHouse,
      to: "/",
      isActive: path === "/",
    },
    {
      label: "Airports",
      icon: LuTowerControl,
      to: "/airports-library",
      isActive: path.startsWith("/airports-library"),
    },
    flightTab,
    {
      label: "Statistics",
      icon: LuChartColumn,
      to: "/stats",
      isActive: path.startsWith("/stats"),
    },
    {
      label: "Profile",
      icon: LuUser,
      to: "/me",
      isActive:
        path === "/me" ||
        path.startsWith("/flight-history") ||
        path.startsWith("/aircraft-history") ||
        path.startsWith("/travels") ||
        path.startsWith("/rotations"),
    },
  ];
}

function useOperationsTabs(path: string): Tab[] {
  const pendingDelays = usePendingDelayCount();

  return [
    {
      label: "Flight plans",
      icon: LuFileClock,
      to: "/flights",
      isActive: path.startsWith("/flights"),
    },
    {
      label: "Current",
      icon: LuPlaneTakeoff,
      to: "/current-flights",
      isActive: path.startsWith("/current-flights"),
    },
    {
      label: "Delays",
      icon: LuClock,
      to: "/delays",
      isActive: path.startsWith("/delays"),
      badge: pendingDelays,
    },
    {
      label: "Profile",
      icon: LuUser,
      to: "/me",
      isActive:
        path === "/me" ||
        path.startsWith("/finished-flights") ||
        path.startsWith("/airports") ||
        path.startsWith("/cabin-layouts") ||
        path.startsWith("/cargo-holds") ||
        path.startsWith("/postcards") ||
        path.startsWith("/operators") ||
        path.startsWith("/data-changes"),
    },
  ];
}

function useAdminTabs(path: string): Tab[] {
  const pendingDataChanges = usePendingChangeRequestCount();

  return [
    {
      label: "Data changes",
      icon: LuFileDiff,
      to: "/data-changes",
      isActive: path.startsWith("/data-changes"),
      badge: pendingDataChanges,
    },
    {
      label: "Profile",
      icon: LuUser,
      to: "/me",
      isActive: path.startsWith("/me"),
    },
  ];
}

type RoleTabs = {
  operationsTabs: Tab[];
  pilotTabs: Tab[];
  adminTabs: Tab[];
};

function tabsForRole(role: UserRole, { operationsTabs, pilotTabs, adminTabs }: RoleTabs): Tab[] {
  switch (role) {
    case UserRole.Operations:
      return operationsTabs;
    case UserRole.CabinCrew:
      return pilotTabs;
    case UserRole.Admin:
      return adminTabs;
  }
}

export function BottomNav() {
  const { user } = useAuth();
  const path = useLocation().pathname;
  const pilotTabs = usePilotTabs(path);
  const operationsTabs = useOperationsTabs(path);
  const adminTabs = useAdminTabs(path);
  const role = user?.role ?? null;
  const tabs = role === null ? [] : tabsForRole(role, { operationsTabs, pilotTabs, adminTabs });
  const isInstalledApp = useInstalledApp();

  if (user === null) {
    return null;
  }

  return (
    <nav
      aria-label="Primary"
      className={`bottom-nav ${isInstalledApp ? "bottom-nav-installed" : ""} fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white pb-[var(--bottom-nav-safe-bottom)] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-7 before:bg-linear-to-t before:from-gray-100/90 before:to-transparent md:hidden dark:border-gray-800 dark:bg-gray-900 dark:before:from-gray-950/90`}
    >
      <ul className="flex items-stretch">
        {tabs.map((tab) => (
          <li key={tab.label} className="bottom-nav-slot flex flex-1">
            {tab.raised !== undefined && tab.to !== null ? (
              <BottomNavRaisedTab
                label={tab.label}
                icon={tab.icon}
                to={tab.to}
                isActive={tab.isActive}
                tone={tab.raised}
              />
            ) : (
              <BottomNavTab label={tab.label} icon={tab.icon} to={tab.to} isActive={tab.isActive} badge={tab.badge} />
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
