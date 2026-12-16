import { Button } from "flowbite-react";
import React, { useState } from "react";
import { LuRefreshCw } from "react-icons/lu";
import { useToast } from "~/app-state/useToast";
import { NoticePanel } from "~/features/flight/components/Dashboard/Tracking/Progress/NoticePanel";
import { FlightPlanRevisionModal } from "~/features/flight/components/Modal/FlightPlanRevisionModal";
import { useFlightPlanRevisions } from "~/features/flight/hooks/useFlightPlanRevisions";
import type { FlightEvent } from "~/features/flight/model/flight.model";
import type { PendingFlightPlanRevision } from "~/features/flight/model/flightPlanRevision.model";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const TITLE = "New F-PLN revision available";

const CONFLICT = 409;
const UNPROCESSABLE = 422;

type Props = {
  flightId: string;
  flightNumber: string;
  events: FlightEvent[];
  onBehalfOfCaptain: boolean;
  look: "button" | "notice";
  onDecided: () => void;
};

function failureMessage(reason: unknown, action: string): string {
  const failure = reason as { statusCode?: number; message?: unknown };

  if (failure?.statusCode === CONFLICT) {
    return "This revision is no longer waiting: it was decided on, or SimBrief has a newer one.";
  }

  if (failure?.statusCode === UNPROCESSABLE && typeof failure.message === "string") {
    return failure.message;
  }

  return `Could not ${action} the revision. Try again.`;
}

type FlightPlanRevisionButtonProps = {
  onClick: () => void;
};

export function FlightPlanRevisionButton({ onClick }: FlightPlanRevisionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition-colors hover:border-amber-300 hover:bg-amber-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 pointer-coarse:min-h-11 dark:border-amber-500/30 dark:bg-amber-900/40 dark:text-amber-300 dark:hover:bg-amber-900/60"
    >
      <LuRefreshCw aria-hidden={true} className="size-4 shrink-0" />
      {TITLE}
    </button>
  );
}

type RevisionNoticeProps = {
  revision: PendingFlightPlanRevision;
  onClick: () => void;
};

function RevisionNotice({ revision, onClick }: RevisionNoticeProps) {
  return (
    <NoticePanel
      tone="warning"
      icon={LuRefreshCw}
      title={TITLE}
      description={
        <>
          SimBrief release <span className="font-mono font-bold">{revision.release ?? "?"}</span> was found at{" "}
          <span className="font-mono font-bold">
            <FormattedIcaoTime date={revision.foundAt} />
          </span>{" "}
          and waits for the captain. You can review it on their behalf.
        </>
      }
      action={
        <Button color="alternative" size="sm" onClick={onClick}>
          Review
        </Button>
      }
    />
  );
}

export function FlightPlanRevisionReview({
  flightId,
  flightNumber,
  events,
  onBehalfOfCaptain,
  look,
  onDecided,
}: Props) {
  const { success, error } = useToast();
  const { revisions, accept, reject } = useFlightPlanRevisions(flightId, true, events);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<"accept" | "reject" | null>(null);
  const revision = revisions.pending;

  if (revision === null) {
    return null;
  }

  const decide = async (decision: "accept" | "reject") => {
    setPending(decision);

    try {
      if (decision === "accept") {
        await accept(revision.id);
        success(
          revision.release === null
            ? "Revision accepted. The flight now follows the newer SimBrief plan."
            : `Revision accepted. The flight now follows SimBrief release ${revision.release}.`,
        );
      } else {
        await reject(revision.id);
        success("Revision rejected. The flight keeps the plan it has.");
      }

      setOpen(false);
      onDecided();
    } catch (reason: unknown) {
      error(failureMessage(reason, decision));
    } finally {
      setPending(null);
    }
  };

  return (
    <>
      {look === "button" ? (
        <FlightPlanRevisionButton onClick={() => setOpen(true)} />
      ) : (
        <div className="mb-3">
          <RevisionNotice revision={revision} onClick={() => setOpen(true)} />
        </div>
      )}
      {open && (
        <FlightPlanRevisionModal
          flightNumber={flightNumber}
          revision={revision}
          onBehalfOfCaptain={onBehalfOfCaptain}
          pending={pending}
          accept={() => decide("accept")}
          reject={() => decide("reject")}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}
