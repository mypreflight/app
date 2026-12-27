import { twMerge } from "tailwind-merge";

export type AirportDotTone = "flight" | "etops" | "diversion";

const DOT: Record<AirportDotTone, string> = {
  flight: "bg-indigo-600 dark:bg-indigo-300",
  etops: "bg-sky-700 dark:bg-etops-night",
  diversion: "bg-red-600 dark:bg-red-400",
};

const NAME: Record<AirportDotTone, string> = {
  flight: "text-indigo-700 dark:text-indigo-200",
  etops: "text-sky-700 dark:text-etops-night",
  diversion: "text-red-700 dark:text-red-300",
};

type Props = {
  icaoCode: string;
  tone?: AirportDotTone;
  isOpen?: boolean;
  isClickable?: boolean;
  /** The aircraft stands on it, so its code moves out from under the wings. */
  hasAircraft?: boolean;
};

/** An airport on a route's map, its middle on the airport. */
export function AirportDot({
  icaoCode,
  tone = "flight",
  isOpen = false,
  isClickable = false,
  hasAircraft = false,
}: Props) {
  return (
    <span
      className={twMerge(
        "map-airport-dot absolute flex -translate-x-1/2 -translate-y-[0.9375rem] flex-col items-center gap-0.5 p-2 whitespace-nowrap",
        isClickable && "cursor-pointer",
      )}
    >
      <span
        className={twMerge(
          "size-3.5 rounded-full border-2 border-white shadow-sm dark:border-gray-950",
          DOT[tone],
          isOpen && "bg-indigo-600 ring-2 ring-indigo-600 dark:bg-indigo-400 dark:ring-indigo-400",
        )}
      />
      <span className={twMerge("map-airport-dot-name font-mono text-xs font-bold", NAME[tone], hasAircraft && "mt-4")}>
        {icaoCode}
      </span>
    </span>
  );
}
