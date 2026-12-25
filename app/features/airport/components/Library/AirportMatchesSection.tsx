import React, { useId, useMemo } from "react";
import { AirportListRow } from "~/features/airport/components/Library/AirportListRow";
import { LoadedAirportDiagramPlate } from "~/features/airport/components/Library/LoadedAirportDiagramPlate";
import {
  LIBRARY_EMPTY,
  LIBRARY_HEADING,
  LIBRARY_HEADING_ASIDE,
  LIBRARY_HEADING_ROW,
  LIBRARY_LIST,
  LIBRARY_NOTE,
  LIBRARY_ROW_DIAGRAM,
  LOCAL_TIME_REFRESH_MS,
} from "~/features/airport/components/Library/libraryLayout";
import { usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { type DiagramRunway, DiagramSize } from "~/features/airport/model/airportDiagram.model";
import { AIRPORT_MATCH_LIMIT } from "~/features/airport/model/airportLibrary.model";
import { distanceFromAnchor, isAnchorAirport } from "~/features/airport/model/calculation/nearestAnchor.calculation";
import { matchAirports } from "~/features/airport/model/calculation/searchAirports.calculation";
import type { NearestAnchor } from "~/features/airport/model/nearestAirport.model";
import { useNow } from "~/shared/hooks/useNow";

type Props = {
  airports: AirportMarker[];
  query: string;
  anchor: NearestAnchor | null;
};

const BOUNDARY_ONLY: DiagramRunway[] = [];

function matchCount(total: number): string {
  return total === 1 ? "1 airport" : `${total.toLocaleString("en-US")} airports`;
}

export function AirportMatchesSection({ airports, query, anchor }: Props) {
  const titleId = useId();
  const now = useNow(LOCAL_TIME_REFRESH_MS);
  const { pin, unpin, isPinned } = usePinnedAirports();
  const result = useMemo(() => matchAirports(airports, query, AIRPORT_MATCH_LIMIT), [airports, query]);

  return (
    <section aria-labelledby={titleId}>
      <div className={LIBRARY_HEADING_ROW}>
        <h2 id={titleId} className={LIBRARY_HEADING}>
          Matches
        </h2>
        <span className={LIBRARY_HEADING_ASIDE}>{matchCount(result.total)}</span>
      </div>
      {result.total === 0 ? (
        <p className={LIBRARY_EMPTY}>
          No airport matches “{query.trim()}”.
          <br />
          An airport joins the library when a flight plan uses it.
        </p>
      ) : (
        <>
          <ul className={LIBRARY_LIST}>
            {result.airports.map((airport) => (
              <AirportListRow
                key={airport.id}
                airport={airport}
                diagram={
                  <LoadedAirportDiagramPlate
                    airportId={airport.id}
                    runways={BOUNDARY_ONLY}
                    size={DiagramSize.Row}
                    className={LIBRARY_ROW_DIAGRAM}
                  />
                }
                here={isAnchorAirport(anchor, airport.id)}
                distanceNm={anchor ? distanceFromAnchor(anchor, airport) : null}
                query={query}
                now={now}
                pinned={isPinned(airport.id)}
                onTogglePin={() => (isPinned(airport.id) ? unpin(airport.id) : pin(airport))}
              />
            ))}
          </ul>
          {result.total > result.airports.length && (
            <p className={LIBRARY_NOTE}>
              The first {result.airports.length} of {result.total.toLocaleString("en-US")}. Type more to narrow them
              down.
            </p>
          )}
        </>
      )}
    </section>
  );
}
