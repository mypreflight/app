import type { Schedule } from "~/features/flight/model/flight.model";
import type { SkyPhase } from "~/shared/lib/skyPhase";
import { durationMinutes, formatCompactDuration } from "~/shared/lib/time";
import { dateToIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

const TIMES_OF_DAY: Record<SkyPhase, string> = {
  dawn: "at dawn",
  day: "in daylight",
  dusk: "at dusk",
  night: "at night",
};

export type FlownFigure = {
  label: string;
  value: string;
};

export function describeTakeoff(takeoffTime: Date, sky: SkyPhase): string {
  return `${DAY.format(takeoffTime).replace(",", "")}, took off ${TIMES_OF_DAY[sky]}`;
}

export function flownFigures({ offBlockTime, takeoffTime, arrivalTime, onBlockTime }: Schedule): FlownFigure[] {
  const time = (label: string, at: Date | null) => (at === null ? [] : [{ label, value: `${dateToIcaoTime(at)}z` }]);
  const duration = (label: string, from: Date | null, to: Date | null) =>
    from === null || to === null ? [] : [{ label, value: formatCompactDuration(durationMinutes(from, to)) }];

  return [
    ...time("Takeoff", takeoffTime),
    ...time("Landing", arrivalTime),
    ...duration("In the air", takeoffTime, arrivalTime),
    ...duration("Block time", offBlockTime, onBlockTime),
  ];
}
