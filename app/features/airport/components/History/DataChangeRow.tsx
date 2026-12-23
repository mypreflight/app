import React, { useId, useState } from "react";
import { HiChevronDown } from "react-icons/hi";
import { twMerge } from "tailwind-merge";
import { DataRecordDetails } from "~/features/airport/components/History/DataRecordDetails";
import { hasDetails } from "~/features/airport/model/calculation/dataChange.calculation";
import type { AirportDataChange } from "~/features/airport/model/dataChange.model";
import { dataChangeSummary, dataChangeTitle, importerNote } from "~/features/airport/model/mapper/dataChange.mapper";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  change: AirportDataChange;
};

function ChangeHeading({ change }: Props) {
  const changedAt = new Date(change.changedAt);
  const summary = dataChangeSummary(change);
  const importer = importerNote(change);

  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-gray-900 dark:text-white">{dataChangeTitle(change)}</span>
        {summary !== null && (
          <span
            className={twMerge(
              "mt-0.5 block text-sm text-gray-600 dark:text-gray-300",
              change.failure !== null && "text-amber-700 dark:text-amber-400",
            )}
          >
            {summary}
          </span>
        )}
      </span>
      <span className={twMerge(TINTED_MUTED, "flex shrink-0 flex-wrap gap-x-2 sm:flex-col sm:items-end")}>
        <time dateTime={change.changedAt} className="text-gray-700 dark:text-gray-200">
          <FormattedIcaoDate date={changedAt} /> <FormattedIcaoTime date={changedAt} />
        </time>
        {change.changedBy !== null && <span>{change.changedBy.name}</span>}
        {importer !== null && <span>{importer}</span>}
      </span>
    </span>
  );
}

export function DataChangeRow({ change }: Props) {
  const [isExpanded, setIsExpanded] = useState(false);
  const detailsId = useId();

  return (
    <li className="border-b border-gray-200 last:border-b-0 dark:border-gray-800">
      {hasDetails(change) ? (
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? detailsId : undefined}
          className="flex w-full cursor-pointer items-start gap-3 px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
        >
          <ChangeHeading change={change} />
          <HiChevronDown
            className={twMerge(
              "mt-0.5 size-4 shrink-0 text-gray-500 transition-transform dark:text-gray-400",
              isExpanded && "rotate-180",
            )}
            aria-hidden={true}
          />
        </button>
      ) : (
        <div className="flex items-start gap-3 px-3.5 py-3">
          <ChangeHeading change={change} />
          <span className="size-4 shrink-0" aria-hidden={true} />
        </div>
      )}
      {isExpanded && (
        <div id={detailsId} className="border-t border-gray-200 px-3.5 py-3 dark:border-gray-800">
          <DataRecordDetails records={change.records} />
        </div>
      )}
    </li>
  );
}
