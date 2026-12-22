import React from "react";
import { useAirportPreview } from "~/features/airport/components/Library/airportPreviewContext";
import { PreviewEmptyState } from "~/features/airport/components/Library/PreviewEmptyState";
import { windComponents } from "~/features/airport/model/calculation/wind.calculation";
import { AtisUseChip, WindChip } from "~/features/runway/components/RunwayChips";
import { RunwayList } from "~/features/runway/components/RunwayList";
import { NoFilterMatchesState } from "~/shared/ui/Filter/NoFilterMatchesState";

export default function AirportRunwaysTab() {
  const { airport, runways, isFiltered, clearFilter, wind, runwaysInUse, atisLetter } = useAirportPreview();

  if (runways.length === 0) {
    return isFiltered ? (
      <NoFilterMatchesState subject="runways" onClear={clearFilter} />
    ) : (
      <PreviewEmptyState message="No runways recorded for this airport." />
    );
  }

  return (
    <RunwayList
      airportId={airport.id}
      runways={runways}
      readOnly
      renderEndAside={(end) => (
        <span className="ms-auto flex shrink-0 items-center justify-end gap-2">
          <AtisUseChip
            letter={atisLetter}
            use={{ arrival: runwaysInUse.arrival.includes(end.id), departure: runwaysInUse.departure.includes(end.id) }}
          />
          {wind !== null && (
            <WindChip wind={wind} components={windComponents(wind, end.trueHeading ?? end.magneticHeading)} />
          )}
        </span>
      )}
    />
  );
}
