import {
  CABIN_ROLE_ORDER,
  CAPTAIN_ROLE,
  CREW_ROLE_ALIASES,
  type CrewRoster,
  FIRST_OFFICER_ROLE,
  FLIGHT_DECK_ROLE_ORDER,
  PILOT_ROLES,
  type RosterEntry,
  type RosterPosition,
  type RosterSeat,
} from "~/features/flight/model/crewRoster.model";
import type { CrewMember, Pilot } from "~/features/flight/model/flight.model";

export function crewRoster(pilot: Pilot | null, members: CrewMember[]): CrewRoster {
  const byRole = new Map<string, RosterEntry[]>();

  if (pilot !== null) {
    byRole.set(CAPTAIN_ROLE, [{ id: pilot.id, name: pilot.name, inCommand: true, relief: false }]);
  }

  for (const member of members) {
    if (member.id === pilot?.id) {
      continue;
    }

    const role = CREW_ROLE_ALIASES[member.role] ?? member.role;
    const entries = byRole.get(role) ?? [];
    entries.push({ id: member.id, name: member.name, inCommand: false, relief: false });
    byRole.set(role, entries);
  }

  const flightDeck = withRelief(FLIGHT_DECK_ROLE_ORDER.flatMap((role) => positionOf(role, byRole)));
  const otherRoles = [...byRole.keys()]
    .filter((role) => !FLIGHT_DECK_ROLE_ORDER.includes(role) && !CABIN_ROLE_ORDER.includes(role))
    .sort();
  const cabin = [...CABIN_ROLE_ORDER, ...otherRoles].flatMap((role) => positionOf(role, byRole));

  if (!flightDeck.some((position) => position.role === CAPTAIN_ROLE)) {
    flightDeck.unshift({ role: CAPTAIN_ROLE, entries: [] });
  }

  return {
    flightDeck,
    flightDeckSeats: seatsOf(flightDeck),
    cabin,
    flightDeckCount: headcount(flightDeck),
    cabinCount: headcount(cabin),
  };
}

function seatsOf(positions: RosterPosition[]): RosterSeat[] {
  const seats = positions.flatMap((position) => position.entries.map((entry) => ({ role: position.role, entry })));

  return [...seats.filter((seat) => !seat.entry.relief), ...seats.filter((seat) => seat.entry.relief)];
}

function withRelief(flightDeck: RosterPosition[]): RosterPosition[] {
  const seats = seatsOf(flightDeck);
  const commander = seats.find((seat) => seat.entry.inCommand);
  const coPilot =
    seats.find((seat) => seat.role === FIRST_OFFICER_ROLE) ??
    seats.find((seat) => seat.role === CAPTAIN_ROLE && !seat.entry.inCommand);
  const operating = new Set([commander?.entry.id, coPilot?.entry.id]);

  return flightDeck.map((position) => ({
    role: position.role,
    entries: position.entries.map((entry) => ({
      ...entry,
      relief: PILOT_ROLES.includes(position.role) && !operating.has(entry.id),
    })),
  }));
}

function positionOf(role: string, byRole: Map<string, RosterEntry[]>): RosterPosition[] {
  const entries = byRole.get(role);

  return entries === undefined ? [] : [{ role, entries }];
}

function headcount(positions: RosterPosition[]): number {
  return positions.reduce((total, position) => total + position.entries.length, 0);
}

export function rosterEntries(positions: RosterPosition[]): RosterEntry[] {
  return positions.flatMap((position) => position.entries);
}

export function crewInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return "";
  }

  const first = words[0].charAt(0);
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : "";

  return `${first}${last}`.toUpperCase();
}
