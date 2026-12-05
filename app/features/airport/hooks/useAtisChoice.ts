import { useState } from "react";
import { useAuth } from "~/app-state/useAuth";
import type { AirportWeather } from "~/features/airport/hooks/useAirportWeather";
import type { AirportWeatherReport, AtisSource } from "~/features/airport/model/airport.model";
import type { AtisEnd } from "~/features/airport/model/atis.model";
import { atisReports, atisSources, preferredAtisSource } from "~/features/airport/model/calculation/atis.calculation";
import { resolveAtisSource } from "~/features/airport/model/mapper/airport.mapper";

export type AtisChoice = {
  sources: AtisSource[];
  source: AtisSource | null;
  select: (source: AtisSource) => void;
  reports: AirportWeatherReport[];
};

export function useAtisChoice(
  weather: AirportWeather,
  end: AtisEnd | null,
  initial: AtisSource | null = null,
): AtisChoice {
  const { user } = useAuth();
  const [chosen, setChosen] = useState<AtisSource | null>(initial);
  const all = weather.status === "ready" ? weather.reports : [];
  const sources = atisSources(all, end);
  const source =
    chosen !== null && sources.includes(chosen)
      ? chosen
      : preferredAtisSource(sources, resolveAtisSource(user?.defaultAtisSource));

  return {
    sources,
    source,
    select: setChosen,
    reports: source === null ? [] : atisReports(all, source, end),
  };
}
