import type {
  HistoryFilter,
  HistoryFlight,
  HistoryMonth,
  HistoryOperator,
} from "~/features/flight/model/flightHistory.model";

const MONTH_LABEL = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// Lower case without accents, so "sao" finds São Paulo
function folded(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function searchableText(flight: HistoryFlight): string {
  const airports = [flight.departureAirport, flight.destinationAirport];

  return folded(
    [
      flight.flightNumber,
      flight.operator.shortName,
      ...airports.flatMap((airport) => [airport.iataCode, airport.icaoCode, airport.name, airport.city.name]),
    ].join(" "),
  );
}

export function isHistoryFiltered(filter: HistoryFilter): boolean {
  return filter.operatorId !== null || filter.query.trim() !== "";
}

export function filterHistory(flights: HistoryFlight[], filter: HistoryFilter): HistoryFlight[] {
  const words = folded(filter.query).split(/\s+/).filter(Boolean);

  return flights.filter((flight) => {
    if (filter.operatorId !== null && flight.operator.id !== filter.operatorId) return false;
    if (words.length === 0) return true;
    const text = searchableText(flight);
    return words.every((word) => text.includes(word));
  });
}

// The airlines flown, by IATA code, for the airline chips
export function historyOperators(flights: HistoryFlight[]): HistoryOperator[] {
  const operators = new Map<string, HistoryOperator>();

  for (const flight of flights) {
    operators.set(flight.operator.id, flight.operator);
  }

  return [...operators.values()].sort(
    (a, b) => a.iataCode.localeCompare(b.iataCode) || a.shortName.localeCompare(b.shortName),
  );
}

function monthKey(date: Date | null): string {
  return date === null ? "unknown" : `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Consecutive flights in the month they left their stand, in the order given (latest first)
export function historyMonths(flights: HistoryFlight[]): HistoryMonth[] {
  const months: HistoryMonth[] = [];

  for (const flight of flights) {
    const key = monthKey(flight.offBlock);
    let month = months.at(-1);

    if (month === undefined || month.key !== key) {
      month = {
        key,
        label: flight.offBlock === null ? "Date not recorded" : MONTH_LABEL.format(flight.offBlock),
        flights: [],
        blockMinutes: 0,
      };
      months.push(month);
    }

    month.flights.push(flight);
    month.blockMinutes += flight.blockMinutes ?? 0;
  }

  return months;
}

export function sameFlightIds(one: ReadonlySet<string>, other: ReadonlySet<string>): boolean {
  return one.size === other.size && [...one].every((id) => other.has(id));
}

// The rows seen so far with those just come into view, the same set when none is new
export function withRowsSeen(seen: ReadonlySet<string>, flightIds: ReadonlySet<string>): ReadonlySet<string> {
  return [...flightIds].every((id) => seen.has(id)) ? seen : new Set([...seen, ...flightIds]);
}
