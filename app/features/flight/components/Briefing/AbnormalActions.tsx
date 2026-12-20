import { Button, Tooltip } from "flowbite-react";
import React, { type ReactNode } from "react";
import { FaBan, FaPlaneCircleExclamation, FaTriangleExclamation } from "react-icons/fa6";
import { twMerge } from "tailwind-merge";

const ACTIONS_WINDOW = "Available only between off-block and on-block.";
export const CANCEL_WINDOW = "Available only from check-in until landing.";

export type CancelFlightAction = {
  isPossible: boolean;
  onCancel: () => void;
};

type Props = {
  canDeclareEmergency: boolean;
  canReportDiversion: boolean;
  onDeclareEmergency: () => void;
  onReportDiversion: () => void;
  cancel: CancelFlightAction | null;
  stacked?: boolean;
  className?: string;
};

const STACKED_BUTTON = "h-full w-full py-0";

export function AbnormalActions({
  canDeclareEmergency,
  canReportDiversion,
  onDeclareEmergency,
  onReportDiversion,
  cancel,
  stacked = false,
  className,
}: Props) {
  const button = stacked ? STACKED_BUTTON : undefined;

  return (
    <div className={twMerge(stacked ? "grid grid-rows-2 gap-1.5" : "flex flex-wrap gap-1.5", className)}>
      <Guarded enabled={canDeclareEmergency} reason={ACTIONS_WINDOW} stacked={stacked}>
        <Button
          color="red"
          outline
          size="xs"
          onClick={onDeclareEmergency}
          disabled={!canDeclareEmergency}
          className={button}
        >
          <FaTriangleExclamation className="me-1.5" aria-hidden={true} />
          Declare emergency
        </Button>
      </Guarded>
      <Guarded enabled={canReportDiversion} reason={ACTIONS_WINDOW} stacked={stacked}>
        <Button
          color="red"
          outline
          size="xs"
          onClick={onReportDiversion}
          disabled={!canReportDiversion}
          className={button}
        >
          <FaPlaneCircleExclamation className="me-1.5" aria-hidden={true} />
          Report diversion
        </Button>
      </Guarded>
      {cancel !== null && (
        <Guarded enabled={cancel.isPossible} reason={CANCEL_WINDOW} stacked={stacked}>
          <Button
            color="alternative"
            size="xs"
            onClick={cancel.onCancel}
            disabled={!cancel.isPossible}
            className={button}
          >
            <FaBan className="me-1.5" aria-hidden={true} />
            Cancel flight
          </Button>
        </Guarded>
      )}
    </div>
  );
}

type GuardedProps = {
  enabled: boolean;
  reason: string;
  stacked: boolean;
  children: ReactNode;
};

function Guarded({ enabled, reason, stacked, children }: GuardedProps) {
  if (enabled) {
    return children;
  }

  return (
    <Tooltip content={reason} theme={stacked ? { target: "flex h-full w-full" } : undefined}>
      <span className={stacked ? "flex h-full w-full" : undefined}>{children}</span>
    </Tooltip>
  );
}
