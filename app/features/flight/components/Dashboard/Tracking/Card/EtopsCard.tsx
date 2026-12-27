import { twMerge } from "tailwind-merge";
import { CardFigure, FigureTile } from "~/features/flight/components/Dashboard/Tracking/Card/CardFigure";
import { Countdown } from "~/features/flight/components/Dashboard/Tracking/Card/MomentNote";
import { ZuluTime } from "~/features/flight/components/Dashboard/Tracking/Card/ZuluTime";
import type { MapAirport } from "~/features/flight/model/routeSearch.model";
import { timeOverFix } from "~/features/route/model/calculation/routeTiming.calculation";
import { formatTonnesFromKilograms } from "~/features/route/model/mapper/routeFigures.mapper";
import { type EtopsPlan, type EtopsPoint, EtopsPointKind } from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  plan: EtopsPlan;
  airports: MapAirport[];
  takeoff: Date | null;
  now: Date;
  openAirportId: string | null;
  onOpenAirport: (airportId: string) => void;
};

function timeOver(point: EtopsPoint | undefined, takeoff: Date | null): Date | null {
  return point === undefined || takeoff === null ? null : timeOverFix(takeoff, point.elapsedSeconds);
}

type SegmentTimeProps = {
  label: string;
  at: Date | null;
  now: Date;
};

function SegmentTime({ label, at, now }: SegmentTimeProps) {
  return (
    <CardFigure
      label={label}
      value={at === null ? ABSENT : <ZuluTime at={at} />}
      note={at !== null && <Countdown at={at} now={now} />}
    />
  );
}

/** The flight plan's ETOPS airports and the next point that is as far from both sides. */
export function EtopsCard({ plan, airports, takeoff, now, openAirportId, onOpenAirport }: Props) {
  const pointOf = (kind: EtopsPointKind) => plan.points.find((point) => point.kind === kind);
  const middles = plan.points.filter(({ kind }) => kind === EtopsPointKind.EqualTime);
  const middle = middles.find((point) => (timeOver(point, takeoff) ?? now) >= now) ?? middles.at(-1);

  return (
    <TintedCard title={plan.ruleMinutes === null ? "ETOPS" : `ETOPS ${plan.ruleMinutes} min`}>
      {takeoff !== null && plan.points.length > 0 && (
        <FigureTile>
          <SegmentTime label="Entry" at={timeOver(pointOf(EtopsPointKind.Entry), takeoff)} now={now} />
          <SegmentTime label="Equal time" at={timeOver(middle, takeoff)} now={now} />
          <SegmentTime label="Exit" at={timeOver(pointOf(EtopsPointKind.Exit), takeoff)} now={now} />
        </FigureTile>
      )}
      <ul className="flex flex-col gap-2">
        {plan.airports.map(({ airportId, plannedRunway, suitabilityStart, suitabilityEnd }) => {
          const airport = airports.find(({ id }) => id === airportId);

          return (
            airport !== undefined && (
              <li key={airportId}>
                <button
                  type="button"
                  aria-pressed={airportId === openAirportId}
                  onClick={() => onOpenAirport(airportId)}
                  className={twMerge(
                    TINTED_TILE,
                    "w-full cursor-pointer flex-row items-center justify-between gap-3 p-3 text-start transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-500 aria-pressed:border-indigo-400 dark:hover:border-indigo-500/50 dark:aria-pressed:border-indigo-500",
                  )}
                >
                  <span className="min-w-0 text-sm">
                    <span className="font-mono text-base font-bold text-gray-900 dark:text-white">
                      {airport.icaoCode}
                    </span>
                    <span className="block truncate text-gray-700 dark:text-gray-300">{airport.city.name}</span>
                  </span>
                  <span className="shrink-0 text-end text-sm text-gray-700 dark:text-gray-300">
                    {plannedRunway !== null && (
                      <>
                        Runway <span className="font-mono text-gray-900 dark:text-white">{plannedRunway}</span>
                        <br />
                      </>
                    )}
                    Usable <ZuluTime at={new Date(suitabilityStart)} className="text-gray-900 dark:text-white" /> to{" "}
                    <ZuluTime at={new Date(suitabilityEnd)} className="text-gray-900 dark:text-white" />
                  </span>
                </button>
              </li>
            )
          );
        })}
      </ul>
      {middle !== undefined && (
        <FigureTile className="grid-cols-2">
          <CardFigure
            label="Fuel at equal time"
            value={formatTonnesFromKilograms(middle.fuel?.estimatedOnBoard ?? null)}
            unit="t"
          />
          <CardFigure label="Needed there" value={formatTonnesFromKilograms(middle.fuel?.critical ?? null)} unit="t" />
        </FigureTile>
      )}
    </TintedCard>
  );
}
