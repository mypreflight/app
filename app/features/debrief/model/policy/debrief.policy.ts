import type { Flight } from "~/features/flight/model/flight.model";
import type { User } from "~/features/user/model/user.model";

export function canOpenDebrief({ timesheet }: Pick<Flight, "timesheet">): boolean {
  return (timesheet.actual?.takeoffTime ?? null) !== null;
}

export function mayReadDebrief(captainId: string | null, user: Pick<User, "id"> | null): boolean {
  return captainId !== null && user !== null && captainId === user.id;
}
