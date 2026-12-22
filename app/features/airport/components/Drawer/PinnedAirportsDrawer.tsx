import {
  type KeyboardEvent,
  type Ref,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { LuTowerControl, LuX } from "react-icons/lu";
import { Link, useLocation } from "react-router";
import { twMerge } from "tailwind-merge";
import { DrawerAirportSheet } from "~/features/airport/components/Drawer/DrawerAirportSheet";
import { type AirportRoleBadge, DrawerAirportTab } from "~/features/airport/components/Drawer/DrawerAirportTab";
import { AIRPORT_LIBRARY_BASE } from "~/features/airport/components/Management/airportSections";
import { usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import { useCurrentFlight } from "~/features/flight/hooks/useCurrentFlight";
import { pinnedInFlightOrder } from "~/features/flight/model/calculation/pinnedAirports.calculation";
import type { AirportOnFlightType } from "~/features/flight/model/flight.model";
import { toHuman } from "~/i18n/translate";

export const AIRPORT_DRAWER_PANEL_ID = "airport-drawer-panel";

const CLOSE_MS = 320;
const LIBRARY_BUTTON_ROOM = 64;
const REDUCED_CLOSE_MS = 120;

type Props = {
  actionsRef: Ref<HTMLDivElement> | undefined;
};

function roleBadge(role: AirportOnFlightType | null): AirportRoleBadge | null {
  return role === null
    ? null
    : { short: toHuman.airport.onFlightTypeShort(role), full: toHuman.airport.onFlightType(role) };
}

function closeDelay(): number {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? REDUCED_CLOSE_MS : CLOSE_MS;
}

export function PinnedAirportsDrawer({ actionsRef }: Props) {
  const { pinned, unpin } = usePinnedAirports();
  const { currentFlight } = useCurrentFlight();
  const { pathname } = useLocation();
  const airports = pinnedInFlightOrder(pinned, currentFlight?.airports ?? []);
  const [openId, setOpenId] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [swaps, setSwaps] = useState(0);
  const barTabs = useRef(new Map<string, HTMLButtonElement>());
  const sheetTabs = useRef(new Map<string, HTMLButtonElement>());
  const closeTimer = useRef(0);
  const shownPath = useRef(pathname);
  const returnFocusTo = useRef<string | null>(null);
  const focusSheetTab = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const barRowRef = useRef<HTMLUListElement>(null);
  const [tabsStart, setTabsStart] = useState(LIBRARY_BUTTON_ROOM);
  const open = airports.find(({ airport }) => airport.id === openId) ?? null;

  const close = useCallback(() => {
    if (openId === null || closing) {
      return;
    }

    const closedId = openId;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      dialogRef.current?.close();
      setOpenId(null);
      setClosing(false);
      setSwaps(0);
      returnFocusTo.current = closedId;
    }, closeDelay());
  }, [openId, closing]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const isOpen = openId !== null;

  useLayoutEffect(() => {
    if (!isOpen) {
      return;
    }

    const measure = () => {
      const row = barRowRef.current;
      if (row !== null) {
        const start = row.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(row).paddingInlineStart);
        setTabsStart(Math.max(Math.round(start) - 1, LIBRARY_BUTTON_ROOM));
      }
    };
    measure();
    window.addEventListener("resize", measure);

    return () => window.removeEventListener("resize", measure);
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (openId !== null && dialog !== null && !dialog.open) {
      dialog.showModal();
    }
  }, [openId]);

  useEffect(() => {
    if (openId === null && returnFocusTo.current !== null) {
      barTabs.current.get(returnFocusTo.current)?.focus();
      returnFocusTo.current = null;
    }
    if (openId !== null && focusSheetTab.current) {
      sheetTabs.current.get(openId)?.focus();
      focusSheetTab.current = false;
    }
  }, [openId]);

  useEffect(() => {
    if (shownPath.current !== pathname) {
      shownPath.current = pathname;
      close();
    }
  }, [pathname, close]);

  useEffect(() => {
    if (openId !== null && open === null) {
      dialogRef.current?.close();
      setOpenId(null);
      setClosing(false);
    }
  }, [openId, open]);

  const select = (id: string) => {
    if (closing) {
      return;
    }
    if (openId === id) {
      close();
      return;
    }
    if (openId !== null) {
      setSwaps((count) => count + 1);
    }
    focusSheetTab.current = true;
    if (dialogRef.current !== null && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
    setOpenId(id);
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const target =
      event.key === "ArrowRight"
        ? (index + 1) % airports.length
        : event.key === "ArrowLeft"
          ? (index - 1 + airports.length) % airports.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? airports.length - 1
              : null;

    if (target === null) {
      return;
    }

    event.preventDefault();
    select(airports[target].airport.id);
  };

  const unpinOpen = (id: string) => {
    const index = airports.findIndex(({ airport }) => airport.id === id);
    const next = airports[index + 1] ?? airports[index - 1] ?? null;
    unpin(id);

    if (next === null) {
      setOpenId(null);
      return;
    }

    setSwaps((count) => count + 1);
    focusSheetTab.current = true;
    setOpenId(next.airport.id);
  };

  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  const onDialogKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault();
      close();
    }
  };

  const onDialogClosed = () => {
    if (openId !== null && !closing) {
      window.clearTimeout(closeTimer.current);
      returnFocusTo.current = openId;
      setOpenId(null);
      setSwaps(0);
    }
  };

  return (
    <>
      <footer className="hidden min-w-0 items-start gap-3 pt-2 md:has-[>*:not(:empty)]:flex">
        {airports.length > 0 && (
          <nav aria-label="Pinned airports" className={twMerge("min-w-0 flex-1", isOpen && "invisible")}>
            <ul
              ref={barRowRef}
              className="flex snap-x snap-mandatory gap-2 overflow-x-auto ps-2 [scrollbar-width:none]"
            >
              {airports.map(({ airport, role }) => (
                <li key={airport.id} className="flex">
                  <DrawerAirportTab
                    airport={airport}
                    flightRole={roleBadge(role)}
                    selected={false}
                    inTabList={false}
                    panelId={AIRPORT_DRAWER_PANEL_ID}
                    onSelect={() => select(airport.id)}
                    buttonRef={(element) => {
                      if (element === null) {
                        barTabs.current.delete(airport.id);
                      } else {
                        barTabs.current.set(airport.id, element);
                      }
                    }}
                  />
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div
          ref={actionsRef}
          inert={isOpen}
          className={twMerge(
            "ms-auto shrink-0 transition-[opacity,visibility] duration-150 ease-out empty:hidden motion-reduce:transition-none",
            isOpen && "invisible opacity-0 duration-[120ms]",
          )}
        />
      </footer>

      <dialog
        ref={dialogRef}
        aria-labelledby="airport-drawer-title"
        onCancel={onCancel}
        onClose={onDialogClosed}
        onKeyDown={onDialogKeyDown}
        className="airport-drawer fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden border-0 bg-transparent p-0 text-inherit outline-none backdrop:bg-transparent"
      >
        {open !== null && (
          <>
            <div
              aria-hidden
              data-closing={closing ? "" : undefined}
              onClick={close}
              className="airport-drawer-dim modal-scrim absolute inset-0"
            />
            <section
              aria-labelledby="airport-drawer-title"
              data-closing={closing ? "" : undefined}
              className="airport-drawer-sheet absolute inset-x-0 top-[5.5rem] bottom-0 flex flex-col rounded-t-[20px] border border-b-0 border-(--drawer-edge) bg-(--drawer-surface) shadow-[0_-6px_28px_rgba(15,23,42,0.12)]"
            >
              <div className="relative z-10 flex h-(--drawer-band) shrink-0 items-start gap-3 pe-3 pt-2">
                <div style={{ width: tabsStart }} className="@container flex shrink-0 ps-3 pt-2.5 pe-3">
                  <Link
                    to={AIRPORT_LIBRARY_BASE}
                    viewTransition
                    aria-label="All airports in the Airports library"
                    title="Airports library"
                    className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg border border-gray-200 px-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
                  >
                    <LuTowerControl aria-hidden className="size-4 shrink-0" />
                    <span className="hidden whitespace-nowrap @[10rem]:inline">All airports</span>
                  </Link>
                </div>
                <div
                  role="tablist"
                  aria-label="Pinned airports"
                  className="-ms-[21px] -me-[9px] flex min-w-0 flex-1 gap-2 overflow-x-auto px-[9px] pb-[10px] [scrollbar-width:none]"
                >
                  {airports.map(({ airport, role }, index) => (
                    <DrawerAirportTab
                      key={airport.id}
                      airport={airport}
                      flightRole={roleBadge(role)}
                      selected={airport.id === openId}
                      inTabList={true}
                      panelId={AIRPORT_DRAWER_PANEL_ID}
                      onSelect={() => select(airport.id)}
                      onKeyDown={(event) => onTabKey(event, index)}
                      buttonRef={(element) => {
                        if (element === null) {
                          sheetTabs.current.delete(airport.id);
                        } else {
                          sheetTabs.current.set(airport.id, element);
                        }
                      }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close the airport briefing"
                  title="Close (Esc)"
                  className="mt-2.5 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                >
                  <LuX aria-hidden className="size-4" />
                </button>
              </div>
              <div
                key={open.airport.id}
                id={AIRPORT_DRAWER_PANEL_ID}
                role="tabpanel"
                tabIndex={-1}
                data-swapped={swaps > 0 ? "" : undefined}
                className="airport-drawer-body min-h-0 flex-1 border-t border-(--drawer-edge)"
              >
                <DrawerAirportSheet
                  airport={open.airport}
                  flight={currentFlight}
                  onUnpin={() => unpinOpen(open.airport.id)}
                />
              </div>
            </section>
          </>
        )}
      </dialog>
    </>
  );
}
