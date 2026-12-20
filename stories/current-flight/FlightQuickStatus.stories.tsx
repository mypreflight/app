import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { AdsbProvider } from "~/features/adsb/hooks/useAdsbData";
import { FlightQuickStatus } from "~/features/flight/components/Dashboard/Tracking/Header/FlightQuickStatus";
import { TrackedFlightContext, type TrackedFlightContextType } from "~/features/flight/hooks/useTrackedFlight";
import {
  GsxConnection,
  SimulatorConnection,
  type TransponderStatus,
} from "~/features/flight/model/transponderStatus.model";
import { natFlight, natTrackedFlight } from "../fixtures/briefing";

const GSX_ON = { integrationEnabled: true, autoBoardingEnabled: true, autoDeboardingEnabled: true };

type Heard = Omit<TransponderStatus, "flightId" | "seenAt" | "localFeedPort"> & { secondsAgo: number };

type ReadingsArgs = {
  context: () => TrackedFlightContextType;
};

function withTransponder(heard: Heard | null): () => TrackedFlightContextType {
  return () => {
    const flight = natFlight();

    return {
      ...natTrackedFlight(flight),
      gsxSettings: GSX_ON,
      transponderStatus:
        heard === null
          ? null
          : {
              flightId: flight.id,
              simulator: heard.simulator,
              gsx: heard.gsx,
              localFeedPort: null,
              seenAt: new Date(Date.now() - heard.secondsAgo * 1000),
            },
    };
  };
}

function Readings({ context }: ReadingsArgs) {
  return (
    <TrackedFlightContext.Provider value={context()}>
      <AdsbProvider>
        <div className="w-48 border-t border-gray-200 px-3 py-2.5 dark:border-gray-800">
          <FlightQuickStatus />
        </div>
      </AdsbProvider>
    </TrackedFlightContext.Provider>
  );
}

const meta = {
  title: "Current flight/Readings",
  component: Readings,
  args: {
    context: () => natTrackedFlight(natFlight()),
  },
  argTypes: {
    context: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The flight page's live links, which it puts at the foot of the side menu's flight panel from `md` up through `ShellSlotPortal` with `ShellSlot.MenuReadings`, and in its own header on a phone: the AOC and ADS-B readings, and for a pilot with the GSX integration on a second line their XPNDR, SIM and GSX. Each reading is its name in the colour of its state, green when it's fine; hovering it names the state.",
      },
    },
  },
} satisfies Meta<typeof Readings>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnAFlightPage: Story = {
  parameters: { docs: { description: { story: "A pilot without the GSX integration: AOC and ADS-B only." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTitle("Live link to airline operations: Connected")).toHaveTextContent("AOC");
    await expect(canvas.getByText("ADS-B")).toBeVisible();
    await expect(canvas.queryByText("XPNDR")).toBeNull();
  },
};

export const WithTheGsxIntegration: Story = {
  args: {
    context: withTransponder({ simulator: SimulatorConnection.Connected, gsx: GsxConnection.Connected, secondsAgo: 0 }),
  },
  parameters: { docs: { description: { story: "The Transponder reports in, connected to the simulator and GSX." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTitle("Live link to airline operations: Connected")).toBeVisible();
    await expect(canvas.getByTitle("Transponder on your PC: Online")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to your flight simulator: Connected")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to GSX: Connected")).toBeVisible();
  },
};

export const GsxNotFound: Story = {
  args: {
    context: withTransponder({
      simulator: SimulatorConnection.Disconnected,
      gsx: GsxConnection.Searching,
      secondsAgo: 0,
    }),
  },
  parameters: { docs: { description: { story: "The Transponder runs, but the simulator is closed." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTitle("Transponder’s link to your flight simulator: Disconnected")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to GSX: Not found")).toBeVisible();
  },
};

export const TransponderGoneQuiet: Story = {
  args: {
    context: withTransponder({
      simulator: SimulatorConnection.Connected,
      gsx: GsxConnection.Connected,
      secondsAgo: 120,
    }),
  },
  parameters: {
    docs: { description: { story: "The last report is two minutes old, so what it said about the links is unknown." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTitle("Transponder on your PC: Offline")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to your flight simulator: Unknown")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to GSX: Unknown")).toBeVisible();
  },
};

export const TransponderNeverHeardFrom: Story = {
  args: { context: withTransponder(null) },
  parameters: { docs: { description: { story: "No Transponder has reported for this flight." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByTitle("Transponder on your PC: No signal")).toBeVisible();
  },
};
