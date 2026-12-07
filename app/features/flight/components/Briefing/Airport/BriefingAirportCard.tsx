import React, { type ReactNode, useState } from "react";
import { LuTriangleAlert } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import { useToast } from "~/app-state/useToast";
import { type AirportWeatherReport, resolveWeatherSource } from "~/features/airport";
import { ControlTowerIllustration } from "~/features/airport/components/Airport/ControlTowerIllustration";
import { useAirportWeather } from "~/features/airport/hooks/useAirportWeather";
import { useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import type { AtisEnd } from "~/features/airport/model/atis.model";
import { runwaysInUse, runwayUse } from "~/features/airport/model/calculation/atis.calculation";
import { windComponents } from "~/features/airport/model/calculation/wind.calculation";
import { atisLetter } from "~/features/airport/model/mapper/atis.mapper";
import { metarWind } from "~/features/airport/model/mapper/wind.mapper";
import type { Wind } from "~/features/airport/model/wind.model";
import { AssignButton, RunwayTile, StandTile } from "~/features/flight/components/Briefing/Airport/AirportGroundTiles";
import { BriefingWeatherTiles } from "~/features/flight/components/Briefing/Airport/BriefingWeatherTiles";
import { DiversionNotice } from "~/features/flight/components/Briefing/Airport/DiversionNotice";
import {
  TINTED_CARD,
  TINTED_FIGURE,
  TINTED_MUTED,
  TINTED_STILL,
  TINTED_TILE,
  TINTED_TITLE,
} from "~/features/flight/components/Briefing/tintedCard";
import { SelectParkingPositionModal } from "~/features/flight/components/Modal/SelectParkingPositionModal";
import { SelectRunwayModal } from "~/features/flight/components/Modal/SelectRunwayModal";
import { type EndpointAssignments, useEndpointAssignments } from "~/features/flight/hooks/useEndpointAssignments";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import type { Flight, FlightStatus } from "~/features/flight/model/flight.model";
import {
  canChangeArrivalParkingPosition,
  canChangeArrivalRunway,
  canChangeDepartureParkingPosition,
  canChangeDepartureRunway,
} from "~/features/flight/model/policy/flight.policy";
import { standAircraft } from "~/features/parking-position/model/calculation/standAircraft.calculation";
import type { Runway } from "~/features/runway";
import { AtisElsewhereChip, AtisUseChip, WindChip } from "~/features/runway/components/RunwayChips";
import { useRunwayDesignators } from "~/features/runway/hooks/useRunwayDesignators";
import { useApi } from "~/shared/api/useApi";
import { Container } from "~/shared/ui/Layout/Container";

export type AirportEnd = AtisEnd;

type Editing = "runway" | "parkingPosition" | null;

const TITLES: Record<AirportEnd, string> = {
  departure: "Departure airport",
  arrival: "Arrival airport",
};

const RUNWAY_CHANGEABLE: Record<AirportEnd, (status: FlightStatus) => boolean> = {
  departure: canChangeDepartureRunway,
  arrival: canChangeArrivalRunway,
};

const PARKING_POSITION_CHANGEABLE: Record<AirportEnd, (status: FlightStatus) => boolean> = {
  departure: canChangeDepartureParkingPosition,
  arrival: canChangeArrivalParkingPosition,
};

const RUNWAY_LOCKED_AFTER: Record<AirportEnd, string> = {
  departure: "off-block",
  arrival: "arrival",
};

const PARKING_POSITION_LOCKED_AFTER: Record<AirportEnd, string> = {
  departure: "boarding starts",
  arrival: "on-block",
};

function lockReason(changeable: boolean, diverting: boolean, lockedAfter: string): string | null {
  if (changeable) {
    return null;
  }

  return diverting ? "Cannot assign while diverting" : `Cannot assign after ${lockedAfter}`;
}

function assignedIds(flight: Flight | null, end: AirportEnd) {
  if (flight === null) {
    return { airportId: null, runwayId: null, parkingPositionId: null };
  }

  return end === "departure"
    ? {
        airportId: flight.departureAirport.id,
        runwayId: flight.departureRunwayId,
        parkingPositionId: flight.departureParkingPositionId,
      }
    : {
        airportId: flight.destinationAirport.id,
        runwayId: flight.arrivalRunwayId,
        parkingPositionId: flight.arrivalParkingPositionId,
      };
}

type RunwayChipsInput = {
  runway: Runway | null;
  end: AirportEnd;
  report: AirportWeatherReport | null;
  designators: Map<string, string> | null;
  wind: Wind | null;
};

function runwayChips({ runway, end, report, designators, wind }: RunwayChipsInput): ReactNode {
  if (runway === null) {
    return null;
  }

  const letter = report === null ? null : atisLetter(report.content);
  const use = runwayUse(report, runway.id);
  const elsewhere =
    report === null || designators === null
      ? []
      : runwaysInUse(report, end).flatMap((runwayId) => designators.get(runwayId) ?? []);

  return (
    <>
      {use.arrival || use.departure ? (
        <AtisUseChip letter={letter} use={use} />
      ) : (
        <AtisElsewhereChip letter={letter} end={end} designators={elsewhere} />
      )}
      {wind !== null && (
        <WindChip wind={wind} components={windComponents(wind, runway.trueHeading ?? runway.magneticHeading)} />
      )}
    </>
  );
}

function loadable<Key extends "runway" | "parkingPosition" | "terminal">(assignments: EndpointAssignments, key: Key) {
  return assignments.status === "ready"
    ? ({ loading: false, value: assignments[key] } as const)
    : ({ loading: true } as const);
}

type Props = {
  end: AirportEnd;
};

export function BriefingAirportCard({ end }: Props) {
  const { flight, diversion, reload } = useTrackedFlight();
  const { user } = useAuth();
  const { flightService } = useApi();
  const { success, error } = useToast();
  const [editing, setEditing] = useState<Editing>(null);
  const ids = assignedIds(flight, end);
  const weather = useAirportWeather(ids.airportId);
  const atis = useAtisChoice(weather, end);
  const designators = useRunwayDesignators(ids.airportId);
  const assignments = useEndpointAssignments(ids);

  if (flight === null) {
    return null;
  }

  const airport = end === "departure" ? flight.departureAirport : flight.destinationAirport;
  const activeDiversion = end === "arrival" ? diversion : null;
  const canChangeRunway = activeDiversion === null && RUNWAY_CHANGEABLE[end](flight.status);
  const canChangeParkingPosition = activeDiversion === null && PARKING_POSITION_CHANGEABLE[end](flight.status);
  const kind = end === "departure" ? "Departure" : "Arrival";
  const diverting = activeDiversion !== null;
  const runwayLock = lockReason(canChangeRunway, diverting, RUNWAY_LOCKED_AFTER[end]);
  const wind =
    weather.status === "ready" ? metarWind(weather.reports, resolveWeatherSource(user?.defaultWeatherSource)) : null;
  const parkingPositionLock = lockReason(canChangeParkingPosition, diverting, PARKING_POSITION_LOCKED_AFTER[end]);

  const assign = async (call: () => Promise<void>, subject: string) => {
    try {
      await call();
      setEditing(null);
      await reload();
      success(`${kind} ${subject} updated.`);
    } catch {
      error(`Failed to update ${kind.toLowerCase()} ${subject}. Try again.`);
    }
  };

  const stand = (
    <StandTile
      key="stand"
      stand={loadable(assignments, "parkingPosition")}
      terminal={assignments.status === "ready" ? assignments.terminal : null}
      aircraft={standAircraft(flight.aircraft.airframe)}
      lock={parkingPositionLock}
      action={
        canChangeParkingPosition ? (
          <AssignButton
            assigned={ids.parkingPositionId !== null}
            subject="parking stand"
            onClick={() => setEditing("parkingPosition")}
          />
        ) : null
      }
    />
  );
  const runway = (
    <RunwayTile
      key="runway"
      title={`${kind} runway`}
      chips={runwayChips({
        runway: assignments.status === "ready" ? assignments.runway : null,
        end,
        report: atis.reports[0] ?? null,
        designators,
        wind,
      })}
      assigned={loadable(assignments, "runway")}
      lock={runwayLock}
      action={
        canChangeRunway ? (
          <AssignButton assigned={ids.runwayId !== null} subject="runway" onClick={() => setEditing("runway")} />
        ) : null
      }
    />
  );

  return (
    <Container padding="spacious" className={twMerge("@container/airport", TINTED_CARD, TINTED_STILL)}>
      <div className="flex min-h-7 items-center">
        <h2 className={TINTED_TITLE}>{TITLES[end]}</h2>
      </div>

      {activeDiversion !== null && <DiversionNotice diversion={activeDiversion} />}

      <div className="relative @[20rem]/airport:flex @[20rem]/airport:min-h-17 @[20rem]/airport:items-center @[20rem]/airport:pe-32">
        <p
          className={twMerge(
            "flex min-w-0 flex-col gap-1.5",
            activeDiversion !== null && "line-through decoration-2 opacity-60",
          )}
        >
          <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <Link
              to={`/airports-library/${airport.id}`}
              viewTransition
              className={twMerge(TINTED_FIGURE, "text-3xl/none hover:text-indigo-600 dark:hover:text-indigo-400")}
            >
              {airport.iataCode}
            </Link>
            <span className="text-base text-gray-900 dark:text-white">{airport.name}</span>
          </span>
          <span className={TINTED_MUTED}>
            {airport.city.name}, {airport.country.name} · <span className="font-mono">{airport.icaoCode}</span>
          </span>
        </p>
        <ControlTowerIllustration className="pointer-events-none absolute end-0 bottom-0 hidden h-15 @[20rem]/airport:block" />
      </div>

      <div className="grid grid-cols-1 items-start gap-3 @2xl/airport:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <BriefingWeatherTiles weather={weather} atis={atis} />
        <div className="flex min-w-0 flex-col gap-3">
          {assignments.status === "failed" ? (
            <p className={twMerge(TINTED_TILE, TINTED_MUTED, "flex-row items-center gap-2 p-3 text-sm")}>
              <LuTriangleAlert aria-hidden={true} className="size-4 shrink-0" />
              The runway and stand could not be loaded. Reload the page to try again.
            </p>
          ) : end === "departure" ? (
            [stand, runway]
          ) : (
            [runway, stand]
          )}
        </div>
      </div>

      {editing === "parkingPosition" && canChangeParkingPosition && (
        <SelectParkingPositionModal
          airport={airport}
          currentSelectionId={ids.parkingPositionId}
          select={(parkingPositionId) =>
            assign(
              () =>
                end === "departure"
                  ? flightService.assignDepartureParkingPosition(flight.id, parkingPositionId)
                  : flightService.assignArrivalParkingPosition(flight.id, parkingPositionId),
              "parking stand",
            )
          }
          cancel={() => setEditing(null)}
        />
      )}
      {editing === "runway" && canChangeRunway && (
        <SelectRunwayModal
          airport={airport}
          kind={end}
          weather={weather}
          atisSource={atis.source}
          currentSelectionId={ids.runwayId}
          select={(runwayId) =>
            assign(
              () =>
                end === "departure"
                  ? flightService.assignDepartureRunway(flight.id, runwayId)
                  : flightService.assignArrivalRunway(flight.id, runwayId),
              "runway",
            )
          }
          cancel={() => setEditing(null)}
        />
      )}
    </Container>
  );
}
