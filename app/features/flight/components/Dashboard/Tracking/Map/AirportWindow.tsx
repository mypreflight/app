import { useMemo } from "react";
import { useAuth } from "~/app-state/useAuth";
import { resolveWeatherSource } from "~/features/airport";
import { useAirportRunways } from "~/features/airport/hooks/useAirportRunways";
import { useAirportWeather } from "~/features/airport/hooks/useAirportWeather";
import { type AirportWeatherReport, WeatherInformationType } from "~/features/airport/model/airport.model";
import { CardFigure } from "~/features/flight/components/Dashboard/Tracking/Card/CardFigure";
import { ZuluTime } from "~/features/flight/components/Dashboard/Tracking/Card/ZuluTime";
import type { FlightPathElement } from "~/features/flight/model/flight.model";
import type { MapAirport } from "~/features/flight/model/routeSearch.model";
import { formatBearing, formatFeet } from "~/features/route/model/mapper/routeFigures.mapper";
import type { EtopsAirport } from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { groupRunwaysByPair } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { distanceInNauticalMiles, initialBearing } from "~/shared/lib/greatCircle";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { MAP_WINDOW_RULE, MapWindow } from "~/shared/ui/Map/MapWindow";

type Props = {
  airport: MapAirport;
  /** What the flight plan says about it as an ETOPS airport; null for any other. */
  plan: EtopsAirport | null;
  aircraft: FlightPathElement | null;
  onClose: () => void;
};

function latestMetar(reports: AirportWeatherReport[], preferred: AirportWeatherReport["source"]): string | null {
  const metars = reports.filter(({ informationType }) => informationType === WeatherInformationType.Metar);

  return (metars.find(({ source }) => source === preferred) ?? metars[0])?.content ?? null;
}

/** An airport's window inside the map. */
export function AirportWindow({ airport, plan, aircraft, onClose }: Props) {
  const { user } = useAuth();
  const weather = useAirportWeather(airport.id);
  const wanted = useMemo(() => [airport.id], [airport.id]);
  const runways = useAirportRunways(wanted).get(airport.id) ?? [];
  const { latitude, longitude } = airport.location;
  const metar =
    weather.status === "ready" ? latestMetar(weather.reports, resolveWeatherSource(user?.defaultWeatherSource)) : null;

  return (
    <MapWindow
      label={airport.name}
      title={airport.name}
      subtitle={
        <>
          <span className="font-mono font-medium text-gray-700 dark:text-gray-200">
            {airport.icaoCode} · {airport.iataCode}
          </span>{" "}
          {airport.city.name}, {airport.country.name}
        </>
      }
      closeLabel="Close the airport"
      onClose={onClose}
      className="animate-in fade-in duration-200 motion-reduce:animate-none"
    >
      {aircraft !== null && (
        <div className="grid grid-cols-2 gap-3">
          <CardFigure
            label="From you"
            value={Math.round(distanceInNauticalMiles(aircraft, airport.location)).toLocaleString("en-US")}
            unit="nm"
          />
          <CardFigure
            label="Bearing"
            value={formatBearing(initialBearing(aircraft.latitude, aircraft.longitude, latitude, longitude))}
          />
        </div>
      )}
      {plan !== null && (
        <div className={MAP_WINDOW_RULE}>
          <FigureLabel>ETOPS, from the flight plan</FigureLabel>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <CardFigure
              label="Usable"
              value={
                <>
                  <ZuluTime at={new Date(plan.suitabilityStart)} /> to <ZuluTime at={new Date(plan.suitabilityEnd)} />
                </>
              }
              className="col-span-2"
            />
            <CardFigure label="Planned runway" value={plan.plannedRunway ?? ABSENT} />
            <CardFigure label="Forecast ceiling" value={formatFeet(plan.forecastCeiling)} />
          </div>
        </div>
      )}
      <div className={MAP_WINDOW_RULE}>
        <FigureLabel>METAR</FigureLabel>
        {metar === null ? (
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {weather.status === "loading" ? "Reading the weather…" : "No METAR for this airport."}
          </p>
        ) : (
          <p className="mt-1 font-mono text-sm break-words text-gray-900 dark:text-white">{metar}</p>
        )}
      </div>
      {runways.length > 0 && (
        <div className={MAP_WINDOW_RULE}>
          <FigureLabel>Runways</FigureLabel>
          <ul className="mt-1 flex flex-col gap-1">
            {groupRunwaysByPair(runways).map(({ key, ends }) => (
              <li
                key={key}
                className="flex justify-between font-mono text-sm tabular-nums text-gray-900 dark:text-white"
              >
                {ends.map(({ designator }) => designator).join("/")}
                <span>
                  {ends[0].length.toLocaleString("en-US")}
                  <span className="ms-0.5 text-xs text-gray-500 dark:text-gray-400">m</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </MapWindow>
  );
}
