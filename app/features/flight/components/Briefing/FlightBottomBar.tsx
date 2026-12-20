import React, { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { PinnedAirportCard } from "~/features/airport/components/Pinned/PinnedAirportCard";
import { usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import { AbnormalActions } from "~/features/flight/components/Briefing/AbnormalActions";
import { pinnedInFlightOrder } from "~/features/flight/model/calculation/pinnedAirports.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { toHuman } from "~/i18n/translate";

type Props = {
  flight: Flight;
  canDeclareEmergency: boolean;
  canReportDiversion: boolean;
  onDeclareEmergency: () => void;
  onReportDiversion: () => void;
};

const FADE_OUT = "[mask-image:linear-gradient(to_right,#000_calc(100%-3rem),transparent)]";

export function FlightBottomBar({
  flight,
  canDeclareEmergency,
  canReportDiversion,
  onDeclareEmergency,
  onReportDiversion,
}: Props) {
  const { pinned, unpin } = usePinnedAirports();
  const airports = pinnedInFlightOrder(pinned, flight.airports);
  const listRef = useRef<HTMLUListElement>(null);
  const [overflows, setOverflows] = useState(false);
  const count = airports.length;

  useLayoutEffect(() => {
    const list = listRef.current;

    if (list === null || count === 0) {
      return;
    }

    const measure = () => setOverflows(list.scrollWidth > list.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);

    return () => observer.disconnect();
  }, [count]);

  return (
    <section
      aria-label="Pinned airports and abnormal situations"
      className="grid h-15 grid-cols-[minmax(0,1fr)_11.5rem] items-stretch gap-3"
    >
      {airports.length === 0 ? (
        <p className="self-center text-sm text-gray-500 dark:text-gray-400">
          Airports you pin show here.{" "}
          <Link
            to="/airports-library"
            viewTransition
            className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Airports library
          </Link>
        </p>
      ) : (
        <ul
          ref={listRef}
          aria-label="Pinned airports"
          className={twMerge(
            "flex min-w-0 snap-x snap-mandatory gap-2 overflow-x-auto [scrollbar-width:none]",
            overflows && FADE_OUT,
          )}
        >
          {airports.map(({ airport, role }) => (
            <PinnedAirportCard
              key={airport.id}
              airport={airport}
              role={
                role === null
                  ? null
                  : { short: toHuman.airport.onFlightTypeShort(role), full: toHuman.airport.onFlightType(role) }
              }
              onUnpin={() => unpin(airport.id)}
            />
          ))}
        </ul>
      )}
      <AbnormalActions
        canDeclareEmergency={canDeclareEmergency}
        canReportDiversion={canReportDiversion}
        onDeclareEmergency={onDeclareEmergency}
        onReportDiversion={onReportDiversion}
        cancel={null}
        stacked={true}
      />
    </section>
  );
}
