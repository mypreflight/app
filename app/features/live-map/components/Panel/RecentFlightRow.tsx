import { Link } from "react-router";
import { LiveOperatorMark } from "~/features/live-map/components/Panel/LiveOperatorMark";
import type { RecentFlight } from "~/features/live-map/model/liveMap.model";
import { arrivalClock, arrivalDay, arrivedRoute } from "~/features/live-map/model/mapper/liveFigures.mapper";

type Props = {
  flight: RecentFlight;
  now: Date;
};

export function RecentFlightRow({ flight, now }: Props) {
  return (
    <Link
      to={`/map/${flight.id}`}
      className="group flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:hover:bg-gray-800"
    >
      <span className="flex size-9 shrink-0 items-center justify-center">
        <LiveOperatorMark operator={flight.operator} alt="" className="max-h-[34px]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-semibold text-gray-900 dark:text-white">
          {flight.flightNumber}{" "}
          <span className="text-xs font-normal text-gray-500 dark:text-gray-400">{flight.operator.shortName}</span>
        </span>
        <span className="flex items-baseline gap-1.5 text-xs">
          <span className="font-mono text-gray-700 dark:text-gray-300">{arrivedRoute(flight)}</span>
          {flight.diversion !== null && <span className="text-gray-500 dark:text-gray-400">Diverted</span>}
        </span>
      </span>
      <span className="flex flex-col items-end gap-0.5 whitespace-nowrap text-xs">
        <span className="font-mono tabular-nums text-gray-700 dark:text-gray-300">
          {arrivalClock(flight.onBlockTime)}
        </span>
        <span className="text-gray-500 dark:text-gray-400">{arrivalDay(flight.onBlockTime, now)}</span>
      </span>
    </Link>
  );
}
