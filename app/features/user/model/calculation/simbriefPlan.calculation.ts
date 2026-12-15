import type { PlanAboveSeats, SimbriefFlight } from "~/features/user/model/user.model";

export function planAboveSeats(plan: SimbriefFlight | null): PlanAboveSeats | null {
  const passengers = plan?.passengers ?? null;
  const seats = plan?.aircraft.seats ?? null;

  if (passengers === null || seats === null || passengers <= seats) {
    return null;
  }

  return { registration: plan?.aircraft.registration ?? null, passengers, seats };
}
