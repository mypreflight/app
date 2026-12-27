export type PlannedArrival = {
  star: string;
  /** The fix the arrival starts from, null when the plan has no fix before it. */
  from: string | null;
};

export type PlannedLanding = {
  runway: string;
  course: string;
  /** What the ATIS gives for the runway; null while it names no approach to it. */
  announced: AnnouncedApproach | null;
  /** Null where the airport's map knows no ILS for the runway. */
  ils: LandingIls | null;
};

export type AnnouncedApproach = {
  name: string;
  atisLetter: string | null;
};

export type LandingIls = {
  code: string | null;
  frequency: string | null;
};
