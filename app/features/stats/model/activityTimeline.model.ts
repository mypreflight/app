import type { TimeProvenance } from "~/features/flight/model/blockEvents.model";
import type { FlightServiceType, FlightStatus } from "~/features/flight/model/flight.model";

export type TimelineDay = {
  date: Date;
  at: number;
  today: boolean;
};

export type TimelineStage = "flown" | "flying" | "planned";

export type TimelineTime = {
  time: Date;
  provenance: TimeProvenance;
};

export type TimelineFlight = {
  id: string;
  flightNumber: string;
  fromIata: string;
  toIata: string;
  status: FlightStatus;
  serviceType: FlightServiceType;
  current: boolean;
  stage: TimelineStage;
  offBlock: TimelineTime;
  onBlock: TimelineTime;
  blockMinutes: number;
  at: number;
  span: number;
  flownSpan: number;
  clippedStart: boolean;
  clippedEnd: boolean;
};

export type TimelineGround = {
  iataCode: string;
  from: Date | null;
  until: Date | null;
  at: number;
  span: number;
};

export type ActivityTimeline = {
  now: number;
  days: TimelineDay[];
  flights: TimelineFlight[];
  grounds: TimelineGround[];
  blockMinutes: number;
  flightCount: number;
  inProgress: string | null;
};
