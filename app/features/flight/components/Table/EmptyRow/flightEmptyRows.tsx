import { Button } from "flowbite-react";
import React from "react";
import { Link } from "react-router";
import { BlankLogbookIllustration } from "~/features/flight/components/Table/EmptyRow/BlankLogbookIllustration";
import { OpenRouteIllustration } from "~/features/flight/components/Table/EmptyRow/OpenRouteIllustration";
import { FlightPhase, type ListedFlightPhase } from "~/features/flight/model/flight.model";
import { EmptyStandIllustration } from "~/features/parking-position/components/Table/EmptyStandIllustration";
import type { EmptyRow } from "~/shared/ui/DataTable/dataTable.model";

export const FLIGHT_EMPTY_ROWS: Record<ListedFlightPhase, EmptyRow> = {
  [FlightPhase.Upcoming]: {
    illustration: <EmptyStandIllustration />,
    title: "No flights planned",
    text: "Import a plan from SimBrief or create a flight. It stays here until the pilot checks in.",
  },
  [FlightPhase.Ongoing]: {
    illustration: <OpenRouteIllustration />,
    title: "No flights under way",
    text: "A flight appears here when its pilot checks in, and stays until it closes.",
    action: (
      <Button as={Link} to="/flights" viewTransition color="light" size="xs">
        Open Flight plans
      </Button>
    ),
  },
  [FlightPhase.Finished]: {
    illustration: <BlankLogbookIllustration />,
    title: "No finished flights",
    text: "A flight moves here once it is closed or cancelled.",
  },
};
