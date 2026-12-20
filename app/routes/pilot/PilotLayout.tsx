import { Outlet } from "react-router";
import { usePinCurrentFlightAirports } from "~/features/flight/hooks/usePinCurrentFlightAirports";
import { UserRole } from "~/features/user";
import { AuthGuard } from "~/routes/auth/AuthGuard";

export default function PilotLayout() {
  usePinCurrentFlightAirports();

  return (
    <AuthGuard allowOnly={UserRole.CabinCrew}>
      <Outlet />
    </AuthGuard>
  );
}
