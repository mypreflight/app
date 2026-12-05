import type { CabinSeat } from "~/features/cabin-layout/model/cabinLayout.model";
import { SeatCondition } from "~/features/cabin-layout/model/seatAppearance.model";

export function seatCondition(seat: CabinSeat): SeatCondition | null {
  if (seat.blocked) {
    return SeatCondition.Blocked;
  }
  if (seat.crewRest) {
    return SeatCondition.CrewRest;
  }
  if (!seat.bookable) {
    return SeatCondition.Unbookable;
  }
  return null;
}
