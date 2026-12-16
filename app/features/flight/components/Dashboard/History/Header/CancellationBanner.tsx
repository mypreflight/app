import React from "react";
import { FaBan } from "react-icons/fa6";
import { Link } from "react-router";
import type { FlightCancellation } from "~/features/flight/model/cancellation.model";
import { toHuman } from "~/i18n/translate";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

type Props = {
  cancellation: FlightCancellation;
};

export function CancellationBanner({ cancellation }: Props) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-500/60 bg-amber-50 px-3 py-2 dark:bg-amber-950/40">
      <FaBan className="mt-1 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden={true} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-xs font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
          Cancelled by {toHuman.flight.canceller(cancellation.cancelledBy)}
          <span className="mx-1.5" aria-hidden={true}>
            ·
          </span>
          <FormattedIcaoDate date={cancellation.cancelledAt} />
        </span>
        <span className="text-sm font-semibold text-amber-800 dark:text-amber-300">
          {toHuman.flight.cancellationReason(cancellation.reason)}
          <span className="mx-1.5 font-normal text-amber-600 dark:text-amber-500" aria-hidden={true}>
            ·
          </span>
          <span className="font-normal">{toHuman.flight.status.standard(cancellation.statusAtCancellation)}</span>
        </span>
        {cancellation.note && <p className="text-sm text-amber-800 dark:text-amber-200">{cancellation.note}</p>}
        {cancellation.replacementFlightId && (
          <Link
            to={`/track/${cancellation.replacementFlightId}`}
            className="w-fit text-sm font-medium text-amber-800 underline underline-offset-2 hover:no-underline dark:text-amber-200"
          >
            Back on the schedule as a new flight
          </Link>
        )}
      </div>
    </div>
  );
}
