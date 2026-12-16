import { Button, Tooltip } from "flowbite-react";
import React, { type ReactNode } from "react";
import { FaBan, FaPlaneCircleExclamation, FaTriangleExclamation } from "react-icons/fa6";
import { twMerge } from "tailwind-merge";
import {
  type BriefingDocumentEntry,
  BriefingDocumentLink,
} from "~/features/flight/components/Briefing/BriefingDocumentLink";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";

type Props = {
  onBoard: BriefingDocumentEntry[];
  records: BriefingDocumentEntry[];
  canDeclareEmergency: boolean;
  canReportDiversion: boolean;
  mayCancelFlight: boolean;
  canCancelFlight: boolean;
  onDeclareEmergency: () => void;
  onReportDiversion: () => void;
  onCancelFlight: () => void;
  className?: string;
};

const ACTIONS_WINDOW = "Available only between off-block and on-block.";
const CANCEL_WINDOW = "Available only from check-in until landing.";
const GROUP_LABEL = "me-1 @min-[65rem]:@max-[74rem]:sr-only";

export function BriefingRecordsStrip({
  onBoard,
  records,
  canDeclareEmergency,
  canReportDiversion,
  mayCancelFlight,
  canCancelFlight,
  onDeclareEmergency,
  onReportDiversion,
  onCancelFlight,
  className,
}: Props) {
  return (
    <section
      aria-label="On board, records and abnormal situations"
      className={twMerge("@container flex flex-wrap items-center gap-x-1.5 gap-y-2", className)}
    >
      <Group label="On board" entries={onBoard} />
      <span className="mx-2 h-5 w-px bg-gray-200 max-sm:hidden dark:bg-gray-800" aria-hidden={true} />
      <Group label="Records" entries={records} />
      <div className="ms-auto flex flex-wrap gap-1.5">
        <Guarded enabled={canDeclareEmergency} reason={ACTIONS_WINDOW}>
          <Button color="red" outline size="xs" onClick={onDeclareEmergency} disabled={!canDeclareEmergency}>
            <FaTriangleExclamation className="me-1.5" aria-hidden={true} />
            Declare emergency
          </Button>
        </Guarded>
        <Guarded enabled={canReportDiversion} reason={ACTIONS_WINDOW}>
          <Button color="red" outline size="xs" onClick={onReportDiversion} disabled={!canReportDiversion}>
            <FaPlaneCircleExclamation className="me-1.5" aria-hidden={true} />
            Report diversion
          </Button>
        </Guarded>
        {mayCancelFlight && (
          <Guarded enabled={canCancelFlight} reason={CANCEL_WINDOW}>
            <Button color="alternative" size="xs" onClick={onCancelFlight} disabled={!canCancelFlight}>
              <FaBan className="me-1.5" aria-hidden={true} />
              Cancel flight
            </Button>
          </Guarded>
        )}
      </div>
    </section>
  );
}

type GroupProps = {
  label: string;
  entries: BriefingDocumentEntry[];
};

function Group({ label, entries }: GroupProps) {
  return (
    <>
      <FieldLabel className={GROUP_LABEL}>{label}</FieldLabel>
      {entries.map((entry) => (
        <BriefingDocumentLink key={entry.document} entry={entry} size="xs" />
      ))}
    </>
  );
}

type GuardedProps = {
  enabled: boolean;
  reason: string;
  children: ReactNode;
};

function Guarded({ enabled, reason, children }: GuardedProps) {
  return enabled ? (
    children
  ) : (
    <Tooltip content={reason}>
      <span>{children}</span>
    </Tooltip>
  );
}
