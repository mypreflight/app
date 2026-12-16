import React, { useState } from "react";
import { LuCloudOff, LuTriangleAlert } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import { AtisSourceSwitch } from "~/features/airport/components/Library/AtisSourceSwitch";
import { WeatherSourceSwitch } from "~/features/airport/components/Library/WeatherSourceSwitch";
import { AtisReport, CodedReport, WeatherNote } from "~/features/airport/components/Weather/AirportWeatherReports";
import type { AirportWeather } from "~/features/airport/hooks/useAirportWeather";
import type { AtisChoice } from "~/features/airport/hooks/useAtisChoice";
import { translateWeatherInformationType, translateWeatherSource } from "~/features/airport/i18n";
import { type AirportWeatherReport, WeatherInformationType } from "~/features/airport/model/airport.model";
import { resolveWeatherSource } from "~/features/airport/model/calculation/airport.calculation";
import { TINTED_TILE } from "~/features/flight/components/Briefing/tintedCard";
import { PanelSection } from "~/shared/ui/Layout/PanelSection";

const CODED_TYPES = [WeatherInformationType.Metar, WeatherInformationType.Taf];
const TILE = twMerge(TINTED_TILE, "gap-2 p-3");
const SECTIONS = "flex flex-col divide-y divide-gray-200 dark:divide-gray-800 *:py-3 *:first:pt-0 *:last:pb-0";

type Props = {
  weather: AirportWeather;
  atis: AtisChoice;
};

export function BriefingWeatherTiles({ weather, atis }: Props) {
  switch (weather.status) {
    case "loading":
      return <WeatherTilesSkeleton />;
    case "failed":
      return (
        <div className={TILE}>
          <WeatherNote icon={LuTriangleAlert}>Weather could not be loaded. Reload the page to try again.</WeatherNote>
        </div>
      );
    case "ready":
      return weather.reports.length === 0 ? (
        <div className={TILE}>
          <WeatherNote icon={LuCloudOff}>No weather reported for this airport.</WeatherNote>
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-3">
          <CodedTile reports={weather.reports} />
          <AtisTile choice={atis} />
        </div>
      );
  }
}

type CodedTileProps = {
  reports: AirportWeatherReport[];
};

function CodedTile({ reports }: CodedTileProps) {
  const { user } = useAuth();
  const [source, setSource] = useState(resolveWeatherSource(user?.defaultWeatherSource));
  const coded = CODED_TYPES.flatMap((type) =>
    reports.filter((report) => report.source === source && report.informationType === type),
  );

  return (
    <div className={TILE}>
      <div>
        <WeatherSourceSwitch tone="tinted" selected={source} onSelect={setSource} />
      </div>
      {coded.length === 0 ? (
        <WeatherNote icon={LuCloudOff}>No METAR or TAF from {translateWeatherSource(source)}.</WeatherNote>
      ) : (
        <div className={SECTIONS}>
          {coded.map((report) => (
            <CodedReport key={report.id} report={report} />
          ))}
        </div>
      )}
    </div>
  );
}

type AtisTileProps = {
  choice: AtisChoice;
};

function AtisTile({ choice }: AtisTileProps) {
  if (choice.source === null) {
    return (
      <div className={TILE}>
        <PanelSection title={translateWeatherInformationType(WeatherInformationType.Atis)}>
          <WeatherNote icon={LuCloudOff}>No ATIS for this airport.</WeatherNote>
        </PanelSection>
      </div>
    );
  }

  return (
    <div className={TILE}>
      {choice.sources.length > 1 && (
        <div>
          <AtisSourceSwitch tone="tinted" sources={choice.sources} selected={choice.source} onSelect={choice.select} />
        </div>
      )}
      <div className={SECTIONS}>
        {choice.reports.map((report) => (
          <AtisReport key={report.id} report={report} />
        ))}
      </div>
    </div>
  );
}

function WeatherTilesSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading weather"
      className="flex animate-pulse flex-col gap-3 motion-reduce:animate-none"
    >
      <div className={TILE}>
        <div className="h-6 w-56 max-w-full rounded-md bg-gray-100 dark:bg-gray-800" />
        <div className="h-3 w-12 rounded bg-gray-100 dark:bg-gray-800" />
        <div className="h-10 rounded-lg bg-gray-100 dark:bg-gray-800" />
        <div className="h-3 w-10 rounded bg-gray-100 dark:bg-gray-800" />
        <div className="h-10 rounded-lg bg-gray-100 dark:bg-gray-800" />
      </div>
      <div className={TILE}>
        <div className="h-3 w-10 rounded bg-gray-100 dark:bg-gray-800" />
        <div className="h-16 rounded-lg bg-gray-100 dark:bg-gray-800" />
      </div>
    </div>
  );
}
