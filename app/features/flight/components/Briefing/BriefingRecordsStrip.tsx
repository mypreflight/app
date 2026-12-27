import React from "react";
import { twMerge } from "tailwind-merge";
import { AbnormalActions, type CancelFlightAction } from "~/features/flight/components/Briefing/AbnormalActions";
import {
  type BriefingDocumentEntry,
  BriefingDocumentLink,
} from "~/features/flight/components/Briefing/BriefingDocumentLink";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";

type Props = {
  plan: BriefingDocumentEntry[];
  onBoard: BriefingDocumentEntry[];
  records: BriefingDocumentEntry[];
  canDeclareEmergency: boolean;
  canReportDiversion: boolean;
  onDeclareEmergency: () => void;
  onReportDiversion: () => void;
  cancel: CancelFlightAction | null;
  className?: string;
};

export function BriefingRecordsStrip({
  plan,
  onBoard,
  records,
  canDeclareEmergency,
  canReportDiversion,
  onDeclareEmergency,
  onReportDiversion,
  cancel,
  className,
}: Props) {
  return (
    <section
      aria-label="Plan, on board, records and abnormal situations"
      className={twMerge("flex flex-wrap items-center gap-x-1.5 gap-y-2", className)}
    >
      <Group label="Plan" entries={plan} />
      <span className="mx-2 h-5 w-px bg-gray-200 max-sm:hidden dark:bg-gray-800" aria-hidden={true} />
      <Group label="On board" entries={onBoard} />
      <span className="mx-2 h-5 w-px bg-gray-200 max-sm:hidden dark:bg-gray-800" aria-hidden={true} />
      <Group label="Records" entries={records} />
      <AbnormalActions
        canDeclareEmergency={canDeclareEmergency}
        canReportDiversion={canReportDiversion}
        onDeclareEmergency={onDeclareEmergency}
        onReportDiversion={onReportDiversion}
        cancel={cancel}
        className="ms-auto"
      />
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
      <FieldLabel className="me-1">{label}</FieldLabel>
      {entries.map((entry) => (
        <BriefingDocumentLink key={entry.document} entry={entry} size="xs" />
      ))}
    </>
  );
}
