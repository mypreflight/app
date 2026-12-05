import type { CrewMember } from "~/features/flight/model/flight.model";

export type FlightCrewState = { status: "loading" } | { status: "failed" } | { status: "ready"; members: CrewMember[] };

export type RosterEntry = {
  id: string;
  name: string;
  inCommand: boolean;
  relief: boolean;
};

export type RosterPosition = {
  role: string;
  entries: RosterEntry[];
};

export type RosterSeat = {
  role: string;
  entry: RosterEntry;
};

export type CrewRoster = {
  flightDeck: RosterPosition[];
  flightDeckSeats: RosterSeat[];
  cabin: RosterPosition[];
  flightDeckCount: number;
  cabinCount: number;
};

export const CAPTAIN_ROLE = "cpt";

export const FIRST_OFFICER_ROLE = "fo";

export const RELIEF_PILOT_ROLE = "rp";

export const PILOT_ROLES = [CAPTAIN_ROLE, FIRST_OFFICER_ROLE, "so", RELIEF_PILOT_ROLE];

export const FLIGHT_DECK_ROLE_ORDER = [CAPTAIN_ROLE, "fo", "so", "fe", "rp"];

export const CABIN_ROLE_ORDER = ["pu", "sfa", "fa"];

export const CREW_ROLE_ALIASES: Record<string, string> = {
  capt: CAPTAIN_ROLE,
};
