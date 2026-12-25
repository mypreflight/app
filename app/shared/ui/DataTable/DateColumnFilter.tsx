import React, { type ReactNode } from "react";
import { ANY_DAY, dayRangeLabel, extendDayRange } from "~/shared/lib/dayRange";
import { ColumnFilter } from "~/shared/ui/DataTable/ColumnFilter";
import type { DayRange } from "~/shared/ui/DataTable/dataTable.model";
import { MonthCalendar } from "~/shared/ui/DataTable/MonthCalendar";

type Props = {
  label: string;
  hint: string;
  range: DayRange;
  onChange: (range: DayRange) => void;
  children?: ReactNode;
};

export function DateColumnFilter({ label, hint, range, onChange, children }: Props) {
  return (
    <ColumnFilter
      label={label}
      restingValue="Any date"
      value={dayRangeLabel(range)}
      hint={hint}
      width={320}
      onClear={() => onChange(ANY_DAY)}
    >
      <MonthCalendar range={range} onPick={(day) => onChange(extendDayRange(range, day))} />
      {children}
    </ColumnFilter>
  );
}
