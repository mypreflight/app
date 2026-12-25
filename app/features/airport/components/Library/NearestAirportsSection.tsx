import React, { type ReactNode, useId } from "react";
import { AirportDiagramPlate } from "~/features/airport/components/Library/AirportDiagramPlate";
import { AirportListRow } from "~/features/airport/components/Library/AirportListRow";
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
import { useNearestAirports } from "~/features/airport/hooks/useNearestAirports";
import { usePinnedAirports } from "~/features/airport/hooks/usePinnedAirports";
import { DiagramSize } from "~/features/airport/model/airportDiagram.model";
import { isAnchorAirport } from "~/features/airport/model/calculation/nearestAnchor.calculation";
import { nearestSource } from "~/features/airport/model/mapper/nearestAirport.mapper";
import type { NearestAnchor } from "~/features/airport/model/nearestAirport.model";
import { useNow } from "~/shared/hooks/useNow";

type Props = {
  anchor: NearestAnchor | null;
  locating: boolean;
};

const SKELETON_ROWS = ["first", "second", "third", "fourth", "fifth"];

function SkeletonRows() {
  return (
    <ul aria-hidden={true} className={LIBRARY_LIST}>
      {SKELETON_ROWS.map((row) => (
        <li
          key={row}
          className="h-15 animate-pulse border-t border-gray-200 bg-gray-50 first:border-t-0 motion-reduce:animate-none dark:border-gray-800 dark:bg-gray-950"
        />
      ))}
    </ul>
  );
}

export function NearestAirportsSection({ anchor, locating }: Props) {
  const titleId = useId();
  const now = useNow(LOCAL_TIME_REFRESH_MS);
  const { airports, measuredFrom, loading, failed } = useNearestAirports(anchor);
  const { pin, unpin, isPinned } = usePinnedAirports();

  let body: ReactNode;
  if (locating || loading) {
    body = <SkeletonRows />;
  } else if (anchor === null || measuredFrom === null) {
    body = (
      <p className={LIBRARY_EMPTY}>
        The nearest airports show once we know where you are. Search to find any airport meanwhile.
      </p>
    );
  } else if (failed) {
    body = <p className={LIBRARY_EMPTY}>The nearest airports can’t be loaded right now. Search to find any airport.</p>;
  } else {
    body = (
      <>
        <ul className={LIBRARY_LIST}>
          {airports.map((airport) => (
            <AirportListRow
              key={airport.id}
              airport={airport}
              diagram={
                <AirportDiagramPlate
                  shape={airport.shape}
                  runways={airport.runways}
                  size={DiagramSize.Row}
                  className={LIBRARY_ROW_DIAGRAM}
                />
              }
              here={isAnchorAirport(measuredFrom, airport.id)}
              distanceNm={airport.distanceNm}
              query=""
              now={now}
              pinned={isPinned(airport.id)}
              onTogglePin={() => (isPinned(airport.id) ? unpin(airport.id) : pin(airport))}
            />
          ))}
        </ul>
        <p className={LIBRARY_NOTE}>The {airports.length} nearest. Search to find any other airport.</p>
      </>
    );
  }

  return (
    <section aria-labelledby={titleId}>
      <div className={LIBRARY_HEADING_ROW}>
        <h2 id={titleId} className={LIBRARY_HEADING}>
          Nearest airports
        </h2>
        {measuredFrom && <span className={LIBRARY_HEADING_ASIDE}>{nearestSource(measuredFrom)}</span>}
      </div>
      {body}
    </section>
  );
}
