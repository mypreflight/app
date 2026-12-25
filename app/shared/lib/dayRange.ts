import { addUtcDays, daysInMonth, fromIsoDate, MONTHS_SHORT_UPPER, toIsoDate, utcDate } from "~/shared/lib/date";
import { padZero } from "~/shared/lib/time";
import type { DayRange } from "~/shared/ui/DataTable/dataTable.model";

const ISO_DAY = /^[12]\d{3}-\d{2}-\d{2}$/;

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const ANY_DAY: DayRange = { from: null, to: null };

export function toIsoDayOrNull(value: string | null): string | null {
  if (value === null || !ISO_DAY.test(value)) return null;

  const date = fromIsoDate(value);

  return Number.isNaN(date.getTime()) || toIsoDate(date) !== value ? null : value;
}

export function dayRangeOf(from: string | null, to: string | null): DayRange {
  const start = toIsoDayOrNull(from);
  const end = toIsoDayOrNull(to);

  return start !== null && end !== null && start > end ? { from: end, to: start } : { from: start, to: end };
}

export function extendDayRange(range: DayRange, day: string): DayRange {
  const isOneDay = range.from !== null && range.from === range.to;

  return isOneDay && range.from !== null && day > range.from ? { from: range.from, to: day } : { from: day, to: day };
}

export function isWithinDays(range: DayRange, first: Date, last: Date = first): boolean {
  return (range.from === null || toIsoDate(last) >= range.from) && (range.to === null || toIsoDate(first) <= range.to);
}

export function isAnyDay(range: DayRange): boolean {
  return range.from === null && range.to === null;
}

function shortDay(day: string): string {
  const date = fromIsoDate(day);

  return `${padZero(date.getUTCDate())}${MONTHS_SHORT_UPPER[date.getUTCMonth()]}`;
}

export function dayRangeLabel(range: DayRange): string | null {
  const { from, to } = range;

  if (from === null) return to === null ? null : `Until ${shortDay(to)}`;
  if (to === null) return `From ${shortDay(from)}`;
  if (from === to) return shortDay(from);

  return from.slice(0, 7) === to.slice(0, 7) ? `${from.slice(8)}–${shortDay(to)}` : `${shortDay(from)}–${shortDay(to)}`;
}

export function weekdayName(date: Date): string {
  return WEEKDAYS[date.getUTCDay()];
}

export function monthName(month: Date): string {
  return `${MONTHS[month.getUTCMonth()]} ${month.getUTCFullYear()}`;
}

export function longDayName(date: Date): string {
  return `${date.getUTCDate()} ${monthName(date)}`;
}

export function startOfUtcMonth(date: Date): Date {
  return utcDate(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

export function shiftMonth(month: Date, by: number): Date {
  return utcDate(month.getUTCFullYear(), month.getUTCMonth() + by, 1);
}

export function daysOfMonth(month: Date): Date[] {
  const length = daysInMonth(month.getUTCFullYear(), month.getUTCMonth());

  return Array.from({ length }, (_, index) => addUtcDays(month, index));
}

export function leadingBlanks(month: Date): number {
  return (month.getUTCDay() + 6) % 7;
}
