import type { Route } from ".react-router/types/app/routes/operations/airports/+types/AirportIndexRoute";
import { redirect } from "react-router";
import {
  AIRPORT_MANAGEMENT_BASE,
  landingSection,
  sectionPath,
} from "~/features/airport/components/Management/airportSections";

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  return redirect(sectionPath(AIRPORT_MANAGEMENT_BASE, params.id, landingSection));
}

export default function AirportIndexRoute() {
  return null;
}
