import React, { useId } from "react";
import { twMerge } from "tailwind-merge";
import type { Airport } from "~/features/airport/model/airport.model";
import { DEBRIEF_HEADER } from "~/features/debrief/components/Section/debriefLayout";
import { describeTakeoff, flownFigures } from "~/features/debrief/model/mapper/debriefHeader.mapper";
import type { Schedule } from "~/features/flight/model/flight.model";
import { skyPhaseAt } from "~/shared/lib/skyPhase";
import { HERO_FIGURE, ON_SKY_MUTED } from "~/shared/ui/Layout/skyBandLayout";

type Props = {
  departure: Pick<Airport, "city" | "timezone">;
  arrival: Pick<Airport, "city">;
  flown: Schedule;
};

export function DebriefHeader({ departure, arrival, flown }: Props) {
  const titleId = useId();
  const { takeoffTime } = flown;

  if (takeoffTime === null) {
    return null;
  }

  const sky = skyPhaseAt(departure.timezone, takeoffTime);
  const route = `${departure.city.name} to ${arrival.city.name}`;

  return (
    <div className="@container/header">
      <section
        aria-labelledby={titleId}
        data-sky={sky}
        className={twMerge(
          "sky-band relative isolate flex flex-col gap-3 overflow-hidden rounded-2xl border border-indigo-300/60 px-4 py-3 @min-[40rem]/header:flex-row @min-[40rem]/header:items-center @min-[40rem]/header:gap-6 dark:border-indigo-300/20",
          DEBRIEF_HEADER,
        )}
      >
        <div className="min-w-0">
          <h2
            id={titleId}
            title={route}
            className="truncate text-xl font-bold tracking-tight text-gray-900 [@container(min-height:52rem)]:text-2xl dark:text-white"
          >
            {route}
          </h2>
          <p
            className={twMerge(
              "truncate text-xs @min-[60rem]/header:[@container(max-height:43.99rem)]:hidden",
              ON_SKY_MUTED,
            )}
          >
            {describeTakeoff(takeoffTime, sky)}
          </p>
        </div>
        <div aria-hidden={true} className="relative hidden min-w-0 flex-1 self-stretch @min-[40rem]/header:block">
          <div className="sky-band-clouds -bottom-3 @min-[60rem]/header:bottom-0 [@container(max-height:43.99rem)]:[--sky-plane:none]" />
        </div>
        <dl className="flex shrink-0 justify-between gap-x-3 @min-[40rem]/header:gap-x-0">
          {flownFigures(flown).map(({ label, value }) => (
            <div
              key={label}
              className="flex flex-col @min-[60rem]/header:[@container(max-height:43.99rem)]:flex-row @min-[60rem]/header:[@container(max-height:43.99rem)]:items-baseline @min-[60rem]/header:[@container(max-height:43.99rem)]:gap-2 border-indigo-900/15 @min-[40rem]/header:border-s @min-[40rem]/header:px-5 @min-[40rem]/header:first:border-s-0 @min-[40rem]/header:last:pe-0 dark:border-indigo-200/20"
            >
              <dt className={twMerge("order-last whitespace-nowrap text-xs", ON_SKY_MUTED)}>{label}</dt>
              <dd
                className={twMerge(
                  HERO_FIGURE,
                  "whitespace-nowrap text-lg/6 @min-[40rem]/header:text-xl/6 [@container(min-height:52rem)]:text-2xl/7",
                )}
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
