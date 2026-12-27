import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { FlightMenu } from "~/features/flight/components/Briefing/FlightMenu";
import { CurrentFlightProvider } from "~/features/flight/hooks/useCurrentFlight";
import { useFlightDocuments } from "~/features/flight/hooks/useFlightDocuments";
import { NextFlightProvider } from "~/features/flight/hooks/useNextFlight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { BriefingDocument } from "~/features/flight/model/briefingDocument.model";
import { FlightServiceType, FlightSource, FlightStatus } from "~/features/flight/model/flight.model";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { RotationStatus } from "~/features/rotation/model/rotation.model";
import { UserRole } from "~/features/user/model/user.model";
import { engineShutdown } from "../../fixtures/abnormal";
import { natFlight, natTrackedFlight, openView } from "../../fixtures/briefing";
import { rotationFixture, shuttleLegs } from "../../fixtures/fleet";
import { CAPTAIN, OPERATIONS_ID } from "../../fixtures/tracking";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";

type MenuArgs = {
  view: TrackingView;
  status: FlightStatus;
  document: BriefingDocument | null;
  source: FlightSource;
  serviceType: FlightServiceType;
  withEmergency: boolean;
  cancel: "none" | "open" | "closed";
};

const onCancel = fn();

function Menu({ view, status, document, cancel }: MenuArgs) {
  const trackingView = openView(natFlight(status), view, document);
  const { groups } = useFlightDocuments(trackingView);

  return (
    <div className="flex w-48 flex-col gap-4">
      <FlightMenu
        trackingView={trackingView}
        groups={groups}
        cancel={cancel === "none" ? null : { isPossible: cancel === "open", onCancel }}
      />
    </div>
  );
}

const onFlight: Decorator = (Story, { args }) => {
  const { status, source, serviceType, withEmergency } = args as MenuArgs;
  const flight = natFlight(status);
  flight.pilot = CAPTAIN;
  flight.source = source;
  flight.serviceType = serviceType;
  const tracked = { ...natTrackedFlight(flight), emergencies: withEmergency ? [engineShutdown] : [] };

  return (
    <TrackedFlightContext.Provider value={tracked}>
      <Story />
    </TrackedFlightContext.Provider>
  );
};

function menu(canvasElement: HTMLElement) {
  return within(canvasElement);
}

function labels(canvasElement: HTMLElement, group: string): string[] {
  const rows = menu(canvasElement).getByRole("list", { name: group }).querySelectorAll("a, [aria-disabled]");

  return Array.from(rows, (row) => row.querySelector("span:not(.sr-only)")?.textContent ?? "");
}

const meta = {
  title: "Current flight/Records/Flight menu",
  component: Menu,
  decorators: [onFlight, signedInAs(UserRole.CabinCrew)],
  args: {
    view: TrackingView.Cruise,
    status: FlightStatus.InCruise,
    document: null,
    source: FlightSource.SimBrief,
    serviceType: FlightServiceType.Passenger,
    withEmergency: false,
    cancel: "open",
  },
  argTypes: {
    view: { control: "inline-radio", options: Object.values(TrackingView) },
    status: { control: "select", options: Object.values(FlightStatus) },
    document: { control: "select", options: [null, ...Object.values(BriefingDocument)] },
    source: { control: "inline-radio", options: Object.values(FlightSource) },
    serviceType: { control: "inline-radio", options: Object.values(FlightServiceType) },
    cancel: { control: "inline-radio", options: ["none", "open", "closed"] },
  },
  parameters: {
    docs: {
      description: {
        component:
          "What the flight page puts in the side menu's flight panel from `md` up, the one place a pilot finds the flight's documents there: the flight's seven views in the order a crew lives them, with “Now” on the one the flight is in, the captain's Flight debrief once the flight has taken off, the rotation the flight belongs to, the plan (OFP, Nav log, Runway analysis, NOTOC), who and what is on board, the records, and Cancel flight for the captain and Operations. A document opens in the side panel over the view, and its row becomes the current one; closing it returns to the view. A document the flight can't have stays listed, dimmed, and says why.",
      },
    },
  },
} satisfies Meta<typeof Menu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InCruise: Story = {
  parameters: { docs: { description: { story: "A SimBrief passenger flight in cruise, on the In cruise view." } } },
  play: async ({ canvasElement }) => {
    const canvas = menu(canvasElement);
    await expect(canvas.getByRole("link", { name: /^In cruise/ })).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("link", { name: /^In cruise/ })).toHaveTextContent("Now");
    await expect(canvas.getByRole("link", { name: "Oceanic" })).not.toHaveAttribute("aria-current");
    await expect(labels(canvasElement, "Plan")).toEqual(["OFP", "Nav log", "Runway analysis", "NOTOC"]);
    await expect(labels(canvasElement, "On board")).toEqual(["Crew", "Passengers", "Cargo", "Fuel"]);
    await expect(labels(canvasElement, "Records")).toEqual(["Timesheet", "Activity log", "Delay report"]);
    await expect(canvas.getByRole("link", { name: "OFP" })).toHaveAttribute(
      "href",
      expect.stringMatching(/\/cruise\?document=ofp$/),
    );
  },
};

export const ADocumentOpen: Story = {
  args: { document: BriefingDocument.Fuel },
  parameters: {
    docs: { description: { story: "The fuel plan is open over the map, so Fuel is the current row, not In cruise." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = menu(canvasElement);
    await expect(canvas.getByRole("link", { name: "Fuel" })).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("link", { name: /^In cruise/ })).not.toHaveAttribute("aria-current");
  },
};

export const OnTheDebrief: Story = {
  args: { view: TrackingView.Debrief },
  parameters: { docs: { description: { story: "The captain, airborne, looking back at the takeoff." } } },
  play: async ({ canvasElement }) => {
    const canvas = menu(canvasElement);
    await expect(canvas.getByRole("link", { name: "Flight debrief" })).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("link", { name: "Flight debrief" })).toHaveAttribute(
      "href",
      expect.stringMatching(/\/debrief$/),
    );
  },
};

export const BeforeTakeoff: Story = {
  args: { status: FlightStatus.TaxiingOut, view: TrackingView.TaxiOut },
  parameters: {
    docs: { description: { story: "Nothing is recorded yet, so Flight debrief is dimmed and says when it opens." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = menu(canvasElement);
    await expect(canvas.queryByRole("link", { name: "Flight debrief" })).toBeNull();
    await expect(canvas.getByText(", Opens after takeoff")).toBeInTheDocument();
  },
};

export const PlannedByHand: Story = {
  args: { source: FlightSource.Manual, status: FlightStatus.CheckedIn, view: TrackingView.Preflight },
  parameters: {
    docs: {
      description: {
        story: "A flight Operations planned without SimBrief, before departure: the SimBrief documents are dimmed.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = menu(canvasElement);
    await expect(canvas.getByRole("link", { name: /^Preflight/ })).toHaveAttribute("aria-current", "page");
    await expect(canvas.queryByRole("link", { name: "OFP" })).toBeNull();
    await expect(canvas.getByText("OFP").closest("[aria-disabled]")).not.toBeNull();
    await expect(canvas.getAllByText(", Available for flights planned with SimBrief.")).toHaveLength(3);
    await expect(canvas.getByRole("link", { name: "NOTOC" })).toBeVisible();
  },
};

export const ACargoFlight: Story = {
  args: { serviceType: FlightServiceType.Cargo },
  parameters: { docs: { description: { story: "A freighter carries no passengers, so that document is dimmed." } } },
  play: async ({ canvasElement }) => {
    await expect(menu(canvasElement).getByText(", Cargo flights have no passenger list.")).toBeInTheDocument();
  },
};

export const WithAnEmergencyOnRecord: Story = {
  args: { withEmergency: true },
  parameters: {
    docs: { description: { story: "An emergency is on record, so the records gain Emergencies and diversions." } },
  },
  play: async ({ canvasElement }) => {
    await expect(labels(canvasElement, "Records")).toContain("Emergencies and diversions");
  },
};

export const InARotation: Story = {
  decorators: [
    (Story) => (
      <CurrentFlightProvider>
        <NextFlightProvider>
          <Story />
        </NextFlightProvider>
      </CurrentFlightProvider>
    ),
    signedInAs(UserRole.CabinCrew),
    withApi({
      rotationService: {
        fetchMine: async () => [
          rotationFixture({
            status: RotationStatus.InProgress,
            legs: shuttleLegs.map((leg, index) =>
              index === 0 ? { ...leg, flight: { id: natFlight().id, flightNumber: "LH82", status: "in_cruise" } } : leg,
            ),
          }),
        ],
      },
      flightService: { fetchAllFlights: async () => ({ flights: [], totalCount: 0 }) },
    }),
  ],
  parameters: {
    docs: { description: { story: "The flight is a leg of the pilot's rotation in progress, which the panel links." } },
  },
  play: async ({ canvasElement }) => {
    const rotation = within(await menu(canvasElement).findByRole("list", { name: "Rotation" }));
    await expect(rotation.getByRole("link", { name: "BOS-PHL-JFK-BOS 2026-12-16" })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/rotations\//),
    );
  },
};

export const CancellingBeforeLanding: Story = {
  parameters: { docs: { description: { story: "The captain or Operations, from check-in until landing." } } },
  play: async ({ canvasElement }) => {
    await userEvent.click(menu(canvasElement).getByRole("button", { name: "Cancel flight" }));
    await expect(onCancel).toHaveBeenCalled();
  },
};

export const AfterLanding: Story = {
  args: { cancel: "closed" },
  parameters: { docs: { description: { story: "After landing the flight can no longer be cancelled." } } },
  play: async ({ canvasElement }) => {
    const canvas = menu(canvasElement);
    await expect(canvas.queryByRole("button", { name: "Cancel flight" })).toBeNull();
    await expect(canvas.getByText(", Available only from check-in until landing.")).toBeInTheDocument();
  },
};

export const ForAnotherPilot: Story = {
  args: { cancel: "none" },
  decorators: [signedInAs(UserRole.CabinCrew, OPERATIONS_ID)],
  parameters: {
    docs: { description: { story: "A pilot who isn't the captain gets no Cancel flight or Flight debrief row." } },
  },
  play: async ({ canvasElement }) => {
    await expect(menu(canvasElement).queryByText("Cancel flight")).toBeNull();
    await expect(menu(canvasElement).queryByText("Flight debrief")).toBeNull();
  },
};
