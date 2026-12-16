export type TimelineDay = {
  date: Date;
  at: number;
  today: boolean;
};

export type TimelineFlight = {
  id: string;
  flightNumber: string;
  fromIata: string;
  toIata: string;
  offBlock: Date;
  onBlock: Date;
  blockMinutes: number;
  at: number;
  span: number;
  clippedStart: boolean;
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
};
