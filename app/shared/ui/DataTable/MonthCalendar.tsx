import React, { type KeyboardEvent, useRef, useState } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { fromIsoDate, toIsoDate } from "~/shared/lib/date";
import { daysOfMonth, leadingBlanks, longDayName, monthName, shiftMonth, startOfUtcMonth } from "~/shared/lib/dayRange";
import type { DayRange } from "~/shared/ui/DataTable/dataTable.model";

const WEEKDAY_INITIALS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const DAY_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

const MONTH_BUTTON =
  "flex size-9 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-indigo-300";

type Props = {
  range: DayRange;
  onPick: (day: string) => void;
};

function dayLook(day: string, range: DayRange): string {
  if (day === range.from || day === range.to) {
    return "bg-indigo-600 font-bold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400";
  }

  return range.from !== null && range.to !== null && day > range.from && day < range.to
    ? "rounded-none bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200"
    : "text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-800";
}

export function MonthCalendar({ range, onPick }: Props) {
  const [month, setMonth] = useState(() => startOfUtcMonth(range.from === null ? new Date() : fromIsoDate(range.from)));
  const gridRef = useRef<HTMLFieldSetElement>(null);
  const days = daysOfMonth(month);
  const isoDays = days.map(toIsoDate);
  const tabStop = isoDays.find((day) => day === range.from) ?? isoDays[0];

  const moveByKey = (event: KeyboardEvent<HTMLFieldSetElement>) => {
    const step = DAY_STEPS[event.key];
    if (step === undefined) return;

    const buttons = Array.from(gridRef.current?.querySelectorAll("button") ?? []);
    const current = buttons.indexOf(event.target as HTMLButtonElement);
    event.preventDefault();
    buttons[current + step]?.focus();
  };

  return (
    <div className="flex shrink-0 flex-col gap-1">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setMonth(shiftMonth(month, -1))}
          className={MONTH_BUTTON}
        >
          <LuChevronLeft className="size-4" aria-hidden={true} />
        </button>
        <span aria-live="polite" className="font-semibold text-gray-900 dark:text-white">
          {monthName(month)}
        </span>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setMonth(shiftMonth(month, 1))}
          className={MONTH_BUTTON}
        >
          <LuChevronRight className="size-4" aria-hidden={true} />
        </button>
      </div>

      <div aria-hidden={true} className="grid grid-cols-7">
        {WEEKDAY_INITIALS.map((weekday) => (
          <span key={weekday} className="py-1 text-center text-xs text-gray-500 dark:text-gray-400">
            {weekday}
          </span>
        ))}
      </div>

      <fieldset
        ref={gridRef}
        aria-label={monthName(month)}
        onKeyDown={moveByKey}
        className="grid min-w-0 grid-cols-7 gap-y-0.5"
      >
        {days.map((date, index) => (
          <button
            key={isoDays[index]}
            type="button"
            tabIndex={isoDays[index] === tabStop ? 0 : -1}
            aria-pressed={isoDays[index] === range.from || isoDays[index] === range.to}
            aria-label={longDayName(date)}
            onClick={() => onPick(isoDays[index])}
            style={index === 0 ? { gridColumnStart: leadingBlanks(month) + 1 } : undefined}
            className={twMerge(
              "h-9 cursor-pointer rounded-lg font-mono text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 pointer-coarse:h-11",
              dayLook(isoDays[index], range),
            )}
          >
            {date.getUTCDate()}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
