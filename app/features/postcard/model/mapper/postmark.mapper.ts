const DAY = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
const YEAR = new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: "UTC" });

export function postmarkDay(iso: string): string {
  return DAY.format(new Date(iso)).toUpperCase();
}

export function postmarkYear(iso: string): string {
  return YEAR.format(new Date(iso));
}
