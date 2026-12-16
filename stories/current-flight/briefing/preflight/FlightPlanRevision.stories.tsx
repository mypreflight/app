import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { BriefingPhaseHeader } from "~/features/flight/components/Briefing/BriefingPhaseHeader";
import { FlightPlanRevisionButton } from "~/features/flight/components/Briefing/FlightPlanRevisionReview";
import { FlightPlanRevisionModal } from "~/features/flight/components/Modal/FlightPlanRevisionModal";
import {
  type FlightPlanChanges,
  FlightPlanRevisionStatus,
  FlightPlanUpdateScope,
  type LoadsheetChange,
  type PendingFlightPlanRevision,
  type PlanTimes,
} from "~/features/flight/model/flightPlanRevision.model";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const MINUTE = 60 * 1000;

function times(offBlock: string): PlanTimes {
  const offBlockTime = new Date(offBlock);

  return {
    offBlockTime,
    takeoffTime: new Date(offBlockTime.getTime() + 18 * MINUTE),
    arrivalTime: new Date(offBlockTime.getTime() + 462 * MINUTE),
    onBlockTime: new Date(offBlockTime.getTime() + 472 * MINUTE),
  };
}

const NO_CHANGES: FlightPlanChanges = {
  flightNumber: null,
  atcCallsign: null,
  estimatedTimes: null,
  route: null,
  cruiseAltitude: null,
  routeDistance: null,
  timeEnroute: null,
  alternates: null,
  enrouteAlternate: null,
  etops: null,
  departureRunway: null,
  arrivalRunway: null,
  tripFuel: null,
  loadsheet: null,
};

const LOADSHEET: LoadsheetChange = {
  applies: true,
  currentRevision: 1,
  nextRevision: 2,
  replacesOperationsRevision: false,
  passengers: { before: 348, after: 330 },
  plannedPassengers: 330,
  seats: 364,
  cappedAtSeats: false,
  cargo: { before: 4.3, after: 4.3 },
  payload: { before: 35.8, after: 34.0 },
  zeroFuelWeight: { before: 204.4, after: 202.6 },
  blockFuel: { before: 51.7, after: 51.7 },
  redrawsPassengerList: true,
  redrawsCargoManifest: true,
};

function revision(changes: Partial<FlightPlanChanges>, extra: Partial<PendingFlightPlanRevision> = {}) {
  return {
    id: "5e2a9f71-3c8d-4e06-b1a4-7d9c2f5e8a13",
    release: 2,
    generatedAt: new Date(Date.now() - 6 * MINUTE),
    status: FlightPlanRevisionStatus.Pending,
    foundAt: new Date(Date.now() - 4 * MINUTE),
    decidedAt: null,
    decidedBy: null,
    decidedByScope: null,
    basedOnRelease: 1,
    scope: FlightPlanUpdateScope.Full,
    acceptRefusal: null,
    changes: { ...NO_CHANGES, ...changes },
    ...extra,
  } satisfies PendingFlightPlanRevision;
}

const CORRECTED_DEPARTURE = revision({
  estimatedTimes: { before: times("2026-01-07T09:00:00Z"), after: times("2026-01-07T09:30:00Z") },
  loadsheet: LOADSHEET,
});

const NEW_ROUTE = revision(
  {
    route: {
      before: "ANDIK1S ANDIK DCT RIVER UL980 LOGAN DCT 57N020W 58N030W 58N040W 56N050W DCT PELTU",
      after: "ANDIK1S ANDIK DCT RIVER UL980 LOGAN DCT 56N020W 57N030W 57N040W 55N050W DCT URTAK",
    },
    cruiseAltitude: { before: 35000, after: 37000 },
    routeDistance: { before: 3212, after: 3240 },
    timeEnroute: { before: 444, after: 449 },
    tripFuel: { before: 42.1, after: 42.6 },
    alternates: { before: ["KEWR"], after: ["KEWR", "KBOS"], added: ["KBOS"], removed: [] },
    arrivalRunway: { before: "31L", after: "22R" },
    loadsheet: {
      ...LOADSHEET,
      passengers: { before: 330, after: 330 },
      payload: { before: 34.0, after: 34.0 },
      zeroFuelWeight: { before: 202.6, after: 202.6 },
      blockFuel: { before: 51.7, after: 52.3 },
      redrawsPassengerList: false,
      redrawsCargoManifest: false,
    },
  },
  { release: 4, basedOnRelease: 2 },
);

const ETOPS_ADDED = revision(
  {
    etops: { before: false, after: true, airportsAdded: ["BIKF", "CYYT", "CYQX"], airportsRemoved: [] },
    flightNumber: { before: "LH400", after: "LH402" },
    atcCallsign: { before: "DLH400", after: "DLH402" },
  },
  { release: 3, basedOnRelease: 2 },
);

const ABOVE_SEATS = revision({
  loadsheet: {
    ...LOADSHEET,
    passengers: { before: 348, after: 364 },
    payload: { before: 35.8, after: 37.4 },
    zeroFuelWeight: { before: 204.4, after: 206.0 },
    plannedPassengers: 380,
    cappedAtSeats: true,
    replacesOperationsRevision: true,
    currentRevision: 3,
    nextRevision: 4,
  },
});

const REFUSED = revision(
  { loadsheet: ABOVE_SEATS.changes.loadsheet },
  {
    acceptRefusal:
      "The plan has 380 passengers and the cabin has 364 seats. Your SimBrief settings refuse plans with more passengers than seats.",
  },
);

const AFTER_BOARDING = revision(
  {
    alternates: { before: ["KEWR", "KBOS"], after: ["KEWR"], added: [], removed: ["KBOS"] },
    loadsheet: { ...LOADSHEET, applies: false, nextRevision: null },
  },
  { scope: FlightPlanUpdateScope.PlanOnly },
);

const TITLE = "New F-PLN revision";

const meta = {
  title: "Current flight/Briefing/Preflight/F-PLN revision",
  component: FlightPlanRevisionModal,
  args: {
    flightNumber: "LH400",
    revision: CORRECTED_DEPARTURE,
    onBehalfOfCaptain: false,
    pending: null,
    accept: fn(),
    reject: fn(),
    close: fn(),
  },
  argTypes: {
    revision: { control: false },
    accept: { control: false },
    reject: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from **New F-PLN revision available** under the Preflight briefing's title, for the captain of a flight imported
from SimBrief, and from the notice under the flight header for Operations. It compares the newer SimBrief plan with the
plan the flight uses now and lists only what changes.

- **Accept** applies exactly that plan: estimated times (the schedule stays), route, alternates, ETOPS, runways SimBrief
  changed, the flight number and callsign, and a new loadsheet revision when a figure changes.
- **Reject** keeps the plan the flight has; a later SimBrief release is offered again.
- **Not now** closes the dialog and leaves the revision waiting.

After boarding finishes, until off-block, the plan is applied without its load.
`,
      },
    },
  },
} satisfies Meta<typeof FlightPlanRevisionModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CorrectedDeparture: Story = {
  parameters: {
    docs: { description: { story: "The pilot moved the departure 30 minutes later and dropped 18 passengers." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText("Estimated times")).toBeInTheDocument();
    await expect(dialog.getByText("Loadsheet, revision 1 to 2")).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: /Accept/ }));
    await expect(args.accept).toHaveBeenCalledTimes(1);
    await expect(args.reject).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const NewRouteAndAlternate: Story = {
  args: { revision: NEW_ROUTE },
  parameters: {
    docs: {
      description: {
        story:
          "A new oceanic route, a higher cruise level, KBOS added as an alternate and another arrival runway. Only the block fuel moves on the loadsheet, so nothing is drawn again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText("adds KBOS")).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: "Reject" }));
    await expect(args.reject).toHaveBeenCalledTimes(1);
    await expect(args.accept).not.toHaveBeenCalled();
  },
};

export const EtopsAndRenumbered: Story = {
  args: { revision: ETOPS_ADDED },
  parameters: {
    docs: {
      description: {
        story:
          "Release 3 replaces release 2: the plan turns ETOPS with three more airports, and the flight is renumbered LH402. Accept is a routine confirm, so it also takes ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText(/SimBrief has a newer plan for/)).toHaveTextContent(
      "SimBrief has a newer plan for LH400: release 3, replacing release 2. Accept it to update the flight, or reject it to keep the plan it has.",
    );
    await expect(dialog.getByText("Not ETOPS")).toBeInTheDocument();
    await expect(dialog.getByText("adds BIKF, CYYT, CYQX")).toBeInTheDocument();
    await expect(dialog.getByText("LH402")).toBeInTheDocument();
    await expect(dialog.getByText("DLH402")).toBeInTheDocument();

    await pressConfirmShortcut(canvasElement);

    await expect(args.accept).toHaveBeenCalledTimes(1);
    await expect(args.reject).not.toHaveBeenCalled();
  },
};

export const CappedAtSeats: Story = {
  args: { revision: ABOVE_SEATS, onBehalfOfCaptain: true },
  parameters: {
    docs: {
      description: {
        story:
          "Operations review a plan with more passengers than seats. The loadsheet is capped at the seats and replaces the revision Operations wrote.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText(/on the captain's behalf/)).toHaveTextContent(
      "You decide on the captain's behalf. They see that Operations confirmed it.",
    );
    await expect(dialog.getByText(/SimBrief plans/)).toHaveTextContent(
      "SimBrief plans 380 passengers and the cabin has 364 seats, so the loadsheet carries 364 with SimBrief's weights.",
    );
    await expect(dialog.getByText(/Replaces Operations' loadsheet revision/)).toHaveTextContent(
      "Replaces Operations' loadsheet revision 3.",
    );

    await userEvent.click(dialog.getByRole("button", { name: /Accept/ }));

    await expect(args.accept).toHaveBeenCalledTimes(1);
  },
};

export const NotNow: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Not now and Escape both close the dialog and leave the revision waiting, neither accepted nor rejected.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await userEvent.click(dialog.getByRole("button", { name: /^Not now/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.accept).not.toHaveBeenCalled();
    await expect(args.reject).not.toHaveBeenCalled();
  },
};

export const RefusedAboveSeats: Story = {
  args: { revision: REFUSED },
  parameters: {
    docs: {
      description: {
        story:
          "The captain's SimBrief settings refuse plans above the seats, so Accept is off and the dialog says why.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByRole("button", { name: /Accept/ })).toBeDisabled();
    await expect(dialog.getByText(/refuse plans with more passengers than seats/)).toBeInTheDocument();
  },
};

export const AfterBoarding: Story = {
  args: { revision: AFTER_BOARDING },
  parameters: {
    docs: {
      description: { story: "Boarding has finished: the plan applies without its load, until off-block." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText(/the loadsheet stays at revision/)).toBeInTheDocument();
  },
};

export const InTheBriefingHeader: StoryObj = {
  render: () => (
    <BriefingPhaseHeader
      title="Preflight briefing"
      summary="Boston · off-block 13:00z"
      notice={<FlightPlanRevisionButton onClick={fn()} />}
    />
  ),
  parameters: {
    docs: {
      description: {
        story: "Where the captain finds a waiting revision: under the Preflight briefing's summary line.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Preflight briefing" })).toBeVisible();
    await expect(canvas.getByText("Boston · off-block 13:00z")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "New F-PLN revision available" })).toHaveAttribute(
      "aria-haspopup",
      "dialog",
    );
  },
};
