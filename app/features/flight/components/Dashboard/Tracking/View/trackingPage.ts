import type { ReactNode } from "react";
import type { Flight } from "~/features/flight/model/flight.model";

/** What every view of a flight is given. */
export type TrackingPageProps = {
  flight: Flight;
  now: Date;
  /** Whether the flight is in this view now, and not only the pilot. */
  isCurrent: boolean;
  /** What needs the pilot's attention on any view, such as an unsettled delay. */
  notices: ReactNode;
};
