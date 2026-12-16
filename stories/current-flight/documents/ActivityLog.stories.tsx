import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import {
  type FlightEvent,
  FlightEventScope,
  FlightEventType,
  FlightServiceType,
  GroundServiceSource,
} from "~/features/flight";
import { FlightEventsTimeline } from "~/features/flight/components/Overview/FlightEventsTimeline";
import { TurnaroundService, TurnaroundServiceState } from "~/features/flight/model/turnaroundService.model";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

const PILOT = { id: "fcf6f4bc-290d-43a9-843c-409cd47e143d", name: "Rick Doe" };

function logEntry(
  id: number,
  type: FlightEventType,
  payload: FlightEvent["payload"] = {},
  actor: FlightEvent["actor"] = PILOT,
): FlightEvent {
  return {
    id: `event-${id}`,
    scope: actor === null ? FlightEventScope.System : FlightEventScope.User,
    type,
    payload,
    actor,
    createdAt: new Date(`2025-01-01T12:${String(10 + id).padStart(2, "0")}:00.000Z`),
  };
}

const startedByGsx = logEntry(1, FlightEventType.BoardingWasStarted, { source: GroundServiceSource.Gsx });
const startedInsteadOfGsx = logEntry(2, FlightEventType.OffboardingWasStarted, {
  source: GroundServiceSource.Override,
});

const meta = {
  title: "Current flight/Documents/Activity log",
  component: FlightEventsTimeline,
  args: {
    events: [startedByGsx, startedInsteadOfGsx],
    serviceType: FlightServiceType.Passenger,
  },
  argTypes: {
    serviceType: { control: "inline-radio", options: Object.values(FlightServiceType) },
  },
} satisfies Meta<typeof FlightEventsTimeline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const StartedByGsx: Story = {
  args: { events: [startedByGsx] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Boarding started")).toBeVisible();
    await expect(canvas.getByText("Rick Doe")).toBeVisible();
    await expect(canvas.getByText("Started by GSX")).toBeVisible();
  },
};

export const StartedInsteadOfGsx: Story = {
  args: { events: [startedInsteadOfGsx] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Offboarding started")).toBeVisible();
    await expect(canvas.getByText("Started manually instead of GSX")).toBeVisible();
  },
};

export const FinishedByGsx: Story = {
  args: {
    events: [logEntry(7, FlightEventType.OffboardingWasFinished, { source: GroundServiceSource.Gsx })],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Offboarding finished")).toBeVisible();
    await expect(canvas.getByText("Finished by GSX")).toBeVisible();
    await expect(canvas.queryByText(/^Started/)).toBeNull();
  },
};

export const FinishedInsteadOfGsx: Story = {
  args: {
    events: [logEntry(8, FlightEventType.OffboardingWasFinished, { source: GroundServiceSource.Override })],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Finished manually instead of GSX")).toBeVisible();
  },
};

export const FinishedManually: Story = {
  args: {
    events: [logEntry(9, FlightEventType.OffboardingWasFinished, { source: GroundServiceSource.Manual })],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Offboarding finished")).toBeVisible();
    await expect(canvas.queryByText(/^Finished/)).toBeNull();
  },
};

export const CargoFlight: Story = {
  args: { events: [startedByGsx], serviceType: FlightServiceType.Cargo },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Loading started")).toBeVisible();
    await expect(canvas.getByText("Started by GSX")).toBeVisible();
  },
};

export const StartedManually: Story = {
  args: {
    events: [
      logEntry(3, FlightEventType.BoardingWasStarted, { source: GroundServiceSource.Manual }),
      logEntry(4, FlightEventType.OffboardingWasStarted),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Boarding started")).toBeVisible();
    await expect(canvas.getByText("Offboarding started")).toBeVisible();
    await expect(canvas.queryByText(/^Started/)).toBeNull();
  },
};

export const AtcCallsignChanged: Story = {
  args: { events: [logEntry(5, FlightEventType.AtcCallsignWasChanged)] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("ATC callsign changed")).toBeVisible();
    await expect(canvas.queryByText("flight.atc-callsign-changed")).toBeNull();
  },
};

export const DetectedAutomatically: Story = {
  args: { events: [logEntry(6, FlightEventType.TakeoffWasReported, { automaticallyDetected: true }, null)] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Detected automatically")).toBeVisible();
    await expect(canvas.queryByText(/^Started/)).toBeNull();
  },
};

export const GroundServiceFromGsx: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A service GSX runs other than boarding, as the Transponder reports each change: the company GSX names comes first in the note.",
      },
    },
  },
  args: {
    events: [
      logEntry(12, FlightEventType.TurnaroundServiceWasChanged, {
        service: TurnaroundService.Refueling,
        state: TurnaroundServiceState.Completed,
        operator: "Total Energies",
      }),
      logEntry(11, FlightEventType.TurnaroundServiceWasChanged, {
        service: TurnaroundService.Refueling,
        state: TurnaroundServiceState.Performing,
        operator: "Total Energies",
      }),
      logEntry(10, FlightEventType.TurnaroundServiceWasChanged, {
        service: TurnaroundService.Gpu,
        state: TurnaroundServiceState.Requested,
        operator: null,
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Refuelling finished")).toBeVisible();
    await expect(canvas.getByText("Refuelling started")).toBeVisible();
    await expect(canvas.getByText("Ground power requested")).toBeVisible();
    await expect(canvas.getAllByText("Total Energies · reported by GSX")).toHaveLength(2);
    await expect(canvas.getByText("Reported by GSX")).toBeVisible();
    await expect(canvas.queryByText("Ground service changed")).toBeNull();
  },
};

export const GroundServiceSkipped: Story = {
  parameters: {
    docs: { description: { story: "A service the pilot skipped in the GSX menu." } },
  },
  args: {
    events: [
      logEntry(13, FlightEventType.TurnaroundServiceWasChanged, {
        service: TurnaroundService.Deicing,
        state: TurnaroundServiceState.Bypassed,
        operator: null,
      }),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("De-icing skipped")).toBeVisible();
  },
};

export const StandTakenFromGsx: Story = {
  parameters: {
    docs: {
      description: {
        story: "A stand left empty, filled in from the one GSX has the aircraft parked at.",
      },
    },
  },
  args: {
    events: [logEntry(14, FlightEventType.DepartureParkingPositionWasChanged, { source: GroundServiceSource.Gsx })],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Departure parking stand changed")).toBeVisible();
    await expect(canvas.getByText("Taken from GSX")).toBeVisible();
    await expect(canvas.queryByText("Started by GSX")).toBeNull();
  },
};

export const FlightPlanRevisions: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Newer SimBrief plans: each is issued when MyPreflight imports it, and accepted or rejected when someone decides.",
      },
    },
  },
  args: {
    events: [
      logEntry(15, FlightEventType.FlightPlanRevisionWasFound, { source: "simbrief", release: 2 }, null),
      logEntry(16, FlightEventType.FlightPlanRevisionWasRejected, { source: "simbrief", release: 2 }),
      logEntry(17, FlightEventType.FlightPlanRevisionWasFound, { source: "simbrief", release: 3 }, null),
      logEntry(18, FlightEventType.FlightPlanRevisionWasAccepted, { source: "simbrief", release: 3 }),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByText("Flight plan revision issued")).toHaveLength(2);
    await expect(canvas.getAllByText("From SimBrief")).toHaveLength(2);
    await expect(canvas.getByText("Flight plan revision rejected")).toBeVisible();
    await expect(canvas.getByText("Flight plan revision accepted")).toBeVisible();
    await expect(canvas.getAllByText("Rick Doe")).toHaveLength(2);
  },
};

export const OnAPhone: Story = {
  decorators: [atWidth(CARD_WIDTHS.phone)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Started manually instead of GSX")).toBeVisible();
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth);
  },
};
