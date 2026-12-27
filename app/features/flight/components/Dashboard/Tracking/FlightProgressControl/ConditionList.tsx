import { LuCheck, LuTriangleAlert } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import type { AutomationCondition } from "~/features/flight/model/flightAutomation.model";

type ConditionProps = {
  condition: AutomationCondition;
};

function Condition({ condition }: ConditionProps) {
  const Icon = condition.ok ? LuCheck : LuTriangleAlert;

  return (
    <li
      className={twMerge(
        "flex items-center gap-2 font-semibold",
        condition.ok ? "text-green-700 dark:text-green-400" : "text-amber-700 dark:text-amber-400",
      )}
    >
      <Icon className="size-3 shrink-0" aria-hidden={true} />
      {condition.text}
    </li>
  );
}

type ConditionListProps = {
  conditions: AutomationCondition[];
  className?: string;
};

export function ConditionList({ conditions, className }: ConditionListProps) {
  return (
    <ul className={twMerge("flex flex-col gap-1 text-xs", className)}>
      {conditions.map((condition) => (
        <Condition key={condition.text} condition={condition} />
      ))}
    </ul>
  );
}
