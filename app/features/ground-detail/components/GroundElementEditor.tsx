import { Button } from "flowbite-react";
import React from "react";
import { LuExternalLink, LuX } from "react-icons/lu";
import type { GroundMove } from "~/features/ground-detail/hooks/useGroundMove";
import { describeMove, sameLines } from "~/features/ground-detail/model/calculation/groundGeometry.calculation";
import { GroundCorrectionStatus } from "~/features/ground-detail/model/groundDetail.model";
import type { GroundItem } from "~/features/ground-detail/model/groundItem.model";
import { RowActionButton } from "~/shared/ui/Button/RowAction";
import { dateToZuluStamp } from "~/shared/ui/Date/zuluStamp";
import { FactRow } from "~/shared/ui/Fact/FactRow";

type Props = {
  item: GroundItem;
  move: Omit<GroundMove, "selected">;
};

function standing({ imported, correction }: GroundItem): string {
  if (imported === null) {
    return "OpenStreetMap no longer holds this element, so the correction moves nothing.";
  }

  return correction?.status === GroundCorrectionStatus.Changed
    ? "OpenStreetMap has redrawn this element since it was moved. The position set by hand still applies."
    : "Drag the handle on the map, or focus it and press the arrow keys: 1 m a press, 10 m with Shift.";
}

export function GroundElementEditor({ item, move }: Props) {
  const { imported, correction, label, detail, id } = item;
  const { lines, isMoved, isSaving } = move;
  const distance = imported === null ? null : describeMove(imported, lines);
  const isAwayFromImport = imported !== null && !sameLines(lines, imported);

  return (
    <section
      aria-label={label}
      className="@container flex min-h-64 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
    >
      <header className="flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-3 py-1.5 dark:border-gray-800 dark:bg-gray-950">
        <h3 className="min-w-0 flex-1 truncate text-sm font-bold text-gray-900 dark:text-white">{label}</h3>
        <RowActionButton icon={LuX} label={`Close ${label}`} onClick={() => move.select(null)} />
      </header>

      <dl className="divide-y divide-gray-100 dark:divide-gray-800/60">
        {detail !== null && <FactRow label="Details">{detail}</FactRow>}
        {imported !== null && (
          <FactRow label="Position">
            <span aria-live="polite">
              {distance === null ? "As OpenStreetMap has it" : `${distance} of OpenStreetMap's`}
            </span>
          </FactRow>
        )}
        {correction !== null && (
          <FactRow label="Moved by">
            {correction.correctedBy?.name ?? "A former user"}, {dateToZuluStamp(new Date(correction.correctedAt))}
          </FactRow>
        )}
        <FactRow label="Element">
          <a
            href={`https://www.openstreetmap.org/${id}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {id}
            <LuExternalLink aria-hidden={true} className="size-3.5" />
          </a>
        </FactRow>
      </dl>

      <div className="flex flex-1 flex-col justify-between gap-3 border-t border-gray-200 px-3 py-3 dark:border-gray-800">
        <p className="text-xs text-gray-500 dark:text-gray-400">{standing(item)}</p>
        <div className="flex flex-wrap gap-2">
          {imported === null ? (
            <Button color="light" size="sm" onClick={move.forget} disabled={isSaving}>
              Remove correction
            </Button>
          ) : (
            <>
              <Button color="indigo" size="sm" onClick={move.save} disabled={!isMoved || isSaving}>
                {isSaving ? "Saving…" : "Save position"}
              </Button>
              {isMoved && (
                <Button color="light" size="sm" onClick={move.cancel} disabled={isSaving}>
                  Cancel
                </Button>
              )}
              {correction !== null && isAwayFromImport && (
                <Button color="light" size="sm" onClick={move.putBack} disabled={isSaving}>
                  Put back
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
