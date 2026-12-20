import React from "react";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  rotation: Rotation;
};

export function PilotRotationCancellation({ rotation }: Props) {
  const { cancellationReason, canceledBy, canceledAt } = rotation;

  return (
    <TintedCard title="Cancellation">
      {cancellationReason && <p className="text-sm text-gray-700 dark:text-gray-200">{cancellationReason}</p>}
      {(canceledBy !== null || canceledAt !== null) && (
        <p className={TINTED_MUTED}>
          Cancelled
          {canceledBy !== null && (
            <>
              {" "}
              by <b className="font-semibold text-gray-900 dark:text-white">{canceledBy.name}</b>
            </>
          )}
          {canceledAt !== null && (
            <>
              {" "}
              · <span className="font-mono">{dateToIcaoDate(canceledAt)}</span> <FormattedIcaoTime date={canceledAt} />
            </>
          )}
        </p>
      )}
    </TintedCard>
  );
}
