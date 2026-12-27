import { NextStepPanel } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/NextStepPanel";
import { TroubleshootMenu } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/TroubleshootMenu";
import { useNextStep } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/useNextStep";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

/** The next step of the flight at the foot of a view's first card: a quiet line while something else reports it. */
export function NextStepRow() {
  const step = useNextStep();

  if (step === null) {
    return null;
  }

  const { detail, action, conditions, automatic } = step;

  if (automatic === null) {
    return (
      <div className="@container">
        <NextStepPanel className="h-auto @5xl:flex-row @5xl:items-center @5xl:gap-6" />
      </div>
    );
  }

  return (
    <div className="-mb-1.5 flex items-center justify-between gap-3 border-t border-gray-200 pt-2 dark:border-gray-800">
      <p className={TINTED_MUTED}>{detail}</p>
      <TroubleshootMenu automatic={automatic} conditions={conditions} className="-me-2.25 pointer-coarse:-me-3.25">
        {action}
      </TroubleshootMenu>
    </div>
  );
}
