import React from "react";
import { LuHistory } from "react-icons/lu";
import { DataChangeRow } from "~/features/airport/components/History/DataChangeRow";
import type { AirportDataChange } from "~/features/airport/model/dataChange.model";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";
import { EmptyState } from "~/shared/ui/Layout/EmptyState";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  changes: AirportDataChange[] | null;
  onRetry: () => void;
};

export function AirportDataHistory({ changes, onRetry }: Props) {
  if (changes === null) {
    return <LoadFailedState title="The history could not be loaded" onRetry={onRetry} />;
  }

  return (
    <TintedCard title="Data history">
      {changes.length === 0 ? (
        <EmptyState
          icon={LuHistory}
          title="No changes yet"
          description="Edits, accepted proposals and imports are listed here from now on."
        />
      ) : (
        <ol className={TINTED_TILE} aria-label="Data changes, latest first">
          {changes.map((change) => (
            <DataChangeRow key={change.id} change={change} />
          ))}
        </ol>
      )}
    </TintedCard>
  );
}
