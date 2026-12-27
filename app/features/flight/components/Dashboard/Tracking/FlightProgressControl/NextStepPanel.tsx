import { twMerge } from "tailwind-merge";
import { ClosureWarning } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/ClosureWarning";
import { ConditionList } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/ConditionList";
import { TroubleshootMenu } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/TroubleshootMenu";
import { useNextStep } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/useNextStep";

const ACTION_SLOT = "shrink-0 *:w-full @2xl:w-64 @5xl:w-auto";

type Props = {
  className?: string;
};

export function NextStepPanel({ className }: Props) {
  const step = useNextStep();

  if (step === null) {
    return null;
  }

  const { flight, heading, detail, block, action, conditions, automatic } = step;

  return (
    <div
      className={twMerge(
        "flex h-full flex-col gap-4 rounded-xl bg-gray-50 p-4 dark:bg-gray-800/60",
        "@2xl:flex-row @2xl:items-center @2xl:justify-between @2xl:gap-6 @5xl:flex-col @5xl:items-stretch @5xl:justify-between @5xl:gap-4",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-balance text-xl font-bold text-gray-900 dark:text-white">{heading}</h3>
          {automatic !== null && (
            <TroubleshootMenu automatic={automatic} conditions={conditions} className="-mt-1 -me-1">
              {action}
            </TroubleshootMenu>
          )}
        </div>
        {detail !== null && block === null && (
          <p className="mt-1 text-pretty text-sm text-gray-600 dark:text-gray-300">{detail}</p>
        )}
        {block !== null && <ClosureWarning flightId={flight.id} block={block} />}
        {automatic === null && conditions.length > 0 && <ConditionList conditions={conditions} className="mt-2" />}
      </div>
      {action !== null && automatic === null && <div className={ACTION_SLOT}>{action}</div>}
    </div>
  );
}
