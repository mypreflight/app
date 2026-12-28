import type { IconType } from "react-icons";
import { LuMoon, LuSun, LuSunrise, LuSunset } from "react-icons/lu";
import { AirportFact } from "~/features/airport/components/Info/AirportFact";
import type { Airport } from "~/features/airport/model/airport.model";
import { sunDay } from "~/features/airport/model/calculation/sunDay.calculation";
import type { SunDay } from "~/features/airport/model/sun.model";
import { MINUTE_MS } from "~/shared/lib/time";
import { formatClock } from "~/shared/lib/timezone";

type TimeProps = {
  icon: IconType;
  title: string;
  value: string;
};

function Time({ icon: Icon, title, value }: TimeProps) {
  return (
    <AirportFact icon={<Icon aria-hidden className="size-4.5" />} title={title}>
      <p className="whitespace-nowrap tabular-nums">{value}</p>
    </AirportFact>
  );
}

type SunProps = {
  day: SunDay;
  timezone: string;
};

function SunTimes({ day: { sunriseAt, sunsetAt, isUpAtNoon }, timezone }: SunProps) {
  if (sunriseAt === null && sunsetAt === null) {
    return isUpAtNoon ? (
      <Time icon={LuSun} title="Sun" value="Up all day" />
    ) : (
      <Time icon={LuMoon} title="Sun" value="Down all day" />
    );
  }

  const clock = (at: number | null) => (at === null ? "None today" : formatClock(at + MINUTE_MS / 2, timezone));

  return (
    <>
      <Time icon={LuSunrise} title="Sunrise" value={clock(sunriseAt)} />
      <Time icon={LuSunset} title="Sunset" value={clock(sunsetAt)} />
    </>
  );
}

function readSun(airport: Pick<Airport, "location" | "timezone">, now: number): SunDay | null {
  try {
    return sunDay(now, airport);
  } catch {
    return null;
  }
}

type Props = {
  airport: Pick<Airport, "location" | "timezone">;
  now: number;
};

/** Today's sun at the airport, in its local time. Nothing in a browser too old to know the airport's time zone. */
export function AirportSun({ airport, now }: Props) {
  const day = readSun(airport, now);
  if (day === null) return null;

  return (
    <div className="grid grid-cols-2 gap-4">
      <SunTimes day={day} timezone={airport.timezone} />
    </div>
  );
}
