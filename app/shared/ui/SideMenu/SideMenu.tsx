import React, { type ReactNode, useEffect } from "react";
import type { IconType } from "react-icons";
import { LuPanelLeftClose } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import { ShellSlot, useShellSlotTarget } from "~/app-state/useShellSlots";
import { useSidebar } from "~/app-state/useSidebar";
import logo from "~/assets/logo.svg";
import { UserRole } from "~/features/user";
import { RailClock } from "~/shared/ui/SideMenu/RailClock";
import { SideMenuRailItem } from "~/shared/ui/SideMenu/SideMenuRailItem";
import { useAdminPlaces, useCabinCrewPlaces, useOperationsPlaces } from "~/shared/ui/SideMenu/useMenuPlaces";

export type MenuPlace = {
  key: string;
  label: string;
  title: string;
  icon: IconType;
  to: string | null;
  isCurrent: boolean;
  badge?: number;
  mono?: boolean;
  unavailableReason?: string;
  panel: ReactNode | null;
};

const PANEL_ID = "side-menu-panel";

export function SideMenu() {
  const { user } = useAuth();

  if (user === null) {
    return null;
  }

  switch (user.role) {
    case UserRole.CabinCrew:
      return <CabinCrewSideMenu />;
    case UserRole.Operations:
      return <OperationsSideMenu />;
    case UserRole.Admin:
      return <AdminSideMenu />;
  }
}

function CabinCrewSideMenu() {
  return <SideMenuFrame places={useCabinCrewPlaces()} />;
}

function OperationsSideMenu() {
  return <SideMenuFrame places={useOperationsPlaces()} />;
}

function AdminSideMenu() {
  return <SideMenuFrame places={useAdminPlaces()} />;
}

type FrameProps = {
  places: MenuPlace[];
};

function SideMenuFrame({ places }: FrameProps) {
  const { isPanelShown, toggle, expand, setPanelAvailable } = useSidebar();
  const readingsRef = useShellSlotTarget(ShellSlot.MenuReadings);
  const open = places.find((place) => place.isCurrent) ?? null;
  const hasPanel = open !== null && open.panel !== null;

  useEffect(() => setPanelAvailable(hasPanel), [hasPanel, setPanelAvailable]);

  return (
    <div className="hidden shrink-0 md:flex md:pe-2">
      <aside
        aria-label="Main menu"
        className="flex w-16 flex-col items-center pb-[calc(0.75rem_+_env(safe-area-inset-bottom))]"
      >
        <Link
          to="/"
          replace
          viewTransition
          aria-label="MyPreflight home"
          className="flex h-13 w-full shrink-0 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
        >
          <img src={logo} alt="" className="h-6" />
        </Link>
        <nav aria-label="Places" className="flex flex-col items-center gap-2 pt-1">
          {places.map((place) => {
            const togglesPanel = place.isCurrent && place.panel !== null;

            return (
              <SideMenuRailItem
                key={place.key}
                label={place.label}
                icon={place.icon}
                to={place.to}
                isOpen={place.isCurrent}
                badge={place.badge}
                mono={place.mono}
                unavailableReason={place.unavailableReason}
                controls={togglesPanel ? PANEL_ID : undefined}
                isExpanded={togglesPanel ? isPanelShown : undefined}
                onClick={(event) => {
                  if (togglesPanel) {
                    event.preventDefault();
                    toggle();
                  } else if (place.panel !== null) {
                    expand();
                  }
                }}
              />
            );
          })}
        </nav>
        <div className="mt-auto">
          <RailClock />
        </div>
      </aside>
      <div
        data-shown={isPanelShown}
        className="w-0 overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] data-[shown=true]:w-48 motion-reduce:transition-none"
      >
        <section
          id={PANEL_ID}
          inert={!isPanelShown}
          aria-label={open?.title}
          className="flex h-full w-48 flex-col border-s border-gray-200 px-2 pb-[calc(0.75rem_+_env(safe-area-inset-bottom))] dark:border-gray-800"
        >
          <div className="flex h-13 shrink-0 items-center justify-between gap-2 ps-3">
            <h2
              className={twMerge(
                "min-w-0 truncate text-base font-bold text-gray-900 dark:text-white",
                open?.mono && "font-mono",
              )}
            >
              {open?.title}
            </h2>
            <button
              type="button"
              onClick={toggle}
              aria-label="Hide the menu"
              aria-controls={PANEL_ID}
              title="Hide the menu"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition-colors duration-150 hover:bg-indigo-50 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              <LuPanelLeftClose size={18} aria-hidden={true} />
            </button>
          </div>
          <nav aria-label={open?.title} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pt-1">
            {open?.panel}
          </nav>
          <div
            ref={readingsRef}
            className="mt-3 border-t border-gray-200 px-3 pt-3 empty:hidden dark:border-gray-800"
          />
        </section>
      </div>
    </div>
  );
}
