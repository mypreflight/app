import { Button } from "flowbite-react";
import { useState } from "react";
import { LuArrowLeftRight } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import { useToast } from "~/app-state/useToast";
import { resolveWeatherSource } from "~/features/airport";
import { useAirportWeather } from "~/features/airport/hooks/useAirportWeather";
import { useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import { runwayUse } from "~/features/airport/model/calculation/atis.calculation";
import { windComponents } from "~/features/airport/model/calculation/wind.calculation";
import { atisLetter } from "~/features/airport/model/mapper/atis.mapper";
import { metarWind } from "~/features/airport/model/mapper/wind.mapper";
import { SelectRunwayModal } from "~/features/flight/components/Modal/SelectRunwayModal";
import { useEndpointAssignments } from "~/features/flight/hooks/useEndpointAssignments";
import { useTrackedFlight } from "~/features/flight/hooks/useTrackedFlight";
import type { Flight } from "~/features/flight/model/flight.model";
import { canChangeDepartureRunway } from "~/features/flight/model/policy/flight.policy";
import { AtisUseChip, WindChip } from "~/features/runway/components/RunwayChips";
import { useApi } from "~/shared/api/useApi";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  flight: Flight;
};

/** The departure runway while taxiing to it, with a way to switch it until takeoff. */
export function DepartureRunwayCard({ flight }: Props) {
  const { reload } = useTrackedFlight();
  const { user } = useAuth();
  const { flightService } = useApi();
  const { success, error } = useToast();
  const [isSwitching, setIsSwitching] = useState(false);
  const airport = flight.departureAirport;
  const weather = useAirportWeather(airport.id);
  const atis = useAtisChoice(weather, "departure");
  const assignments = useEndpointAssignments({
    airportId: airport.id,
    runwayId: flight.departureRunwayId,
    parkingPositionId: null,
  });
  const runway = assignments.status === "ready" ? assignments.runway : null;
  const report = atis.current[0] ?? null;
  const use = runway === null ? null : runwayUse(report, runway.id);
  const wind =
    weather.status === "ready" ? metarWind(weather.reports, resolveWeatherSource(user?.defaultWeatherSource)) : null;
  const canSwitch = canChangeDepartureRunway(flight.status);
  const word = flight.departureRunwayId === null ? "Assign" : "Switch";

  const assign = async (runwayId: string) => {
    try {
      await flightService.assignDepartureRunway(flight.id, runwayId);
      setIsSwitching(false);
      await reload();
      success("Departure runway updated.");
    } catch {
      error("Failed to update departure runway. Try again.");
    }
  };

  return (
    <TintedCard
      title="Departure runway"
      aside={
        canSwitch && (
          <Button
            color="alternative"
            size="xs"
            className="-my-1.5 self-center"
            aria-label={`${word} the departure runway`}
            onClick={() => setIsSwitching(true)}
          >
            <LuArrowLeftRight aria-hidden={true} className="me-1.5 size-3.5" />
            {word}
          </Button>
        )
      }
    >
      {runway === null ? (
        <p className={twMerge(TINTED_MUTED, assignments.status === "loading" && "invisible")}>
          {assignments.status === "failed" ? "The runway could not be loaded." : "No runway assigned yet."}
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>
            <span className={twMerge(TINTED_FIGURE, "text-3xl/9")}>{runway.designator}</span>
            <span className={"ms-2.5 font-mono text-sm text-gray-900 dark:text-white"}>{runway.length} m</span>
          </p>
          <span className="flex flex-wrap gap-2">
            {report !== null && use !== null && (use.arrival || use.departure) && (
              <AtisUseChip letter={atisLetter(report.content)} use={use} />
            )}
            {wind !== null && (
              <WindChip wind={wind} components={windComponents(wind, runway.trueHeading ?? runway.magneticHeading)} />
            )}
          </span>
        </div>
      )}
      {isSwitching && canSwitch && (
        <SelectRunwayModal
          airport={airport}
          kind="departure"
          weather={weather}
          atisSource={atis.source}
          currentSelectionId={flight.departureRunwayId}
          select={assign}
          cancel={() => setIsSwitching(false)}
        />
      )}
    </TintedCard>
  );
}
