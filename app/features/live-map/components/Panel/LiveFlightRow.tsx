import { twMerge } from "tailwind-merge";
import { LiveOperatorMark } from "~/features/live-map/components/Panel/LiveOperatorMark";
import type { LiveFlight } from "~/features/live-map/model/liveMap.model";
import { isRowFigureData, routeCodes, rowFigure } from "~/features/live-map/model/mapper/liveFigures.mapper";

type Props = {
  flight: LiveFlight;
  selected: boolean;
  onSelect: (flightId: string) => void;
};

export function LiveFlightRow({ flight, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(flight.id)}
      className="group flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 aria-pressed:bg-indigo-50 dark:hover:bg-gray-800 dark:aria-pressed:bg-indigo-400/10"
    >
      <span className="flex size-9 shrink-0 items-center justify-center">
        <LiveOperatorMark operator={flight.operator} alt="" className="max-h-[34px]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-semibold text-gray-900 group-aria-pressed:text-indigo-700 dark:text-white dark:group-aria-pressed:text-indigo-300">
          {flight.flightNumber}{" "}
          <span className="text-xs font-normal text-gray-500 dark:text-gray-400">{flight.operator.shortName}</span>
        </span>
        <span className="font-mono text-xs text-gray-700 dark:text-gray-300">{routeCodes(flight)}</span>
      </span>
      <span
        className={twMerge(
          "whitespace-nowrap text-right text-xs text-gray-700 dark:text-gray-300",
          isRowFigureData(flight) && "font-mono tabular-nums",
        )}
      >
        {rowFigure(flight)}
      </span>
    </button>
  );
}
