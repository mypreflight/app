import React, { useMemo } from "react";
import { FaChair, FaTriangleExclamation } from "react-icons/fa6";
import { SeatMap } from "~/features/cabin-layout/components/SeatMap/SeatMap";
import type { CabinOrientation } from "~/features/cabin-layout/model/cabinFrame.model";
import type { CabinSeatMap } from "~/features/cabin-layout/model/cabinLayout.model";
import { isDrawable } from "~/features/cabin-layout/model/calculation/seatPosition.calculation";
import type { SeatAddress } from "~/features/cabin-layout/model/seatIndex.model";
import { occupancyMode } from "~/features/flight/components/Cabin/occupancyMode";
import { NoticePanel } from "~/features/flight/components/Dashboard/Tracking/Progress/NoticePanel";
import { passengersOffDrawing } from "~/features/flight/model/calculation/manifest.calculation";
import type { FlightManifest, SpecialServiceRequest } from "~/features/flight/model/flight.model";
import type { LayoutMismatch } from "~/features/flight/model/manifest.model";
import { DataField } from "~/shared/ui/Display/DataField";

type Props = {
  manifest: FlightManifest;
  seatMap: CabinSeatMap | null;
  mismatch: LayoutMismatch | null;
  redrawnRevision: number | null;
  request?: SpecialServiceRequest | null;
  orientation?: CabinOrientation;
  compactFacts?: boolean;
  highlighted?: SeatAddress | null;
  revealHighlighted?: boolean;
  onSeatHover?: (seat: SeatAddress | null) => void;
};

export function CabinOccupancyPanel({
  manifest,
  seatMap,
  mismatch,
  redrawnRevision,
  request = null,
  orientation = "horizontal",
  compactFacts = false,
  highlighted = null,
  revealHighlighted = false,
  onSeatHover,
}: Props) {
  const mode = useMemo(() => occupancyMode(manifest.passengers, request), [manifest.passengers, request]);
  const drawing = seatMap !== null && isDrawable(seatMap) ? seatMap : null;
  const offDrawing = drawing === null ? 0 : passengersOffDrawing(manifest.passengers, drawing);

  return (
    <div className="flex flex-col gap-3">
      {compactFacts ? (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {seatMap !== null && `${seatMap.aircraftTypeDisplayed}, ${seatMap.totalSeats} seats. `}
          Seated against <span className="font-mono">{manifest.cabinLayout}</span>, revision{" "}
          {manifest.cabinLayoutRevision}.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          <DataField label="Cabin layout" value={manifest.cabinLayout} mono />
          <DataField label="Seated against" value={`Revision ${manifest.cabinLayoutRevision}`} />
          <DataField label="Cabin seats" value={seatMap === null ? "—" : String(seatMap.totalSeats)} mono />
          <DataField label="Aircraft" value={seatMap?.aircraftTypeDisplayed ?? "—"} />
        </div>
      )}

      {mismatch !== null && (
        <NoticePanel
          tone="warning"
          icon={FaTriangleExclamation}
          title="Layout does not match this aircraft"
          description={`The cabin is drawn for ${mismatch.drawnFor}, while this leg flies ${mismatch.flying}. Seat numbers match the manifest, but the drawing may not match the cabin you are working in.`}
        />
      )}

      {redrawnRevision !== null && (
        <NoticePanel
          tone="neutral"
          icon={FaChair}
          title="The cabin has been redrawn since this flight was seated"
          description={`The catalogue now holds revision ${redrawnRevision} of ${manifest.cabinLayout}, while this flight was seated against revision ${manifest.cabinLayoutRevision}. The seats the manifest names need not exist in the cabin as it is drawn now, so the drawing is withheld. Every passenger is still on the list.`}
        />
      )}

      {redrawnRevision === null && seatMap === null && (
        <p className="rounded-lg bg-gray-50 px-4 py-6 text-center text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
          The cabin drawing for <span className="font-mono">{manifest.cabinLayout}</span> could not be retrieved. Every
          passenger is still on the list.
        </p>
      )}

      {redrawnRevision === null && seatMap !== null && drawing === null && (
        <p className="rounded-lg bg-gray-50 px-4 py-6 text-center text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
          The cabin of <span className="font-mono">{manifest.cabinLayout}</span> can't be drawn, because where its seats
          are isn't published. Every passenger is still on the list.
        </p>
      )}

      {drawing !== null && (
        <>
          <SeatMap
            seatMap={drawing}
            mode={mode}
            diagramOnly
            orientation={orientation}
            highlighted={highlighted}
            revealHighlighted={revealHighlighted}
            onSeatHover={onSeatHover}
          />

          {offDrawing > 0 && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {offDrawing === 1
                ? "One seated passenger holds a seat the drawing does not carry, and appears on the list only."
                : `${offDrawing} seated passengers hold seats the drawing does not carry, and appear on the list only.`}
            </p>
          )}
        </>
      )}
    </div>
  );
}
