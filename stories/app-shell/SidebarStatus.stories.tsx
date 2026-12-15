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
import { SidebarStatus } from "~/shared/ui/Sidebar/Elements/SidebarStatus";
import { natFlight, natTrackedFlight } from "../fixtures/briefing";

const meta = {
  title: "App shell/Sidebar status",
  component: SidebarStatus,
  args: {
    version: "2.130.0",
  },
  decorators: [
    (Story) => (
      <div className="w-60 px-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "The foot of the sidebar, from `md` up: whatever readings the page adds through `ShellSlotPortal` with `ShellSlot.SidebarStatus`, then the app version and the changelog. The flight page adds its AOC and ADS-B readings, and for a pilot with the GSX integration on a second line with their XPNDR, SIM and GSX. Each reading is its name in the colour of its state, green when it's fine; hovering it names the state.",
      },
    },
  },
} satisfies Meta<typeof SidebarStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

const GSX_ON = { integrationEnabled: true, autoBoardingEnabled: true, autoDeboardingEnabled: true };

function onFlightPage(context: () => TrackedFlightContextType): Story["render"] {
  return (args) => (
    <TrackedFlightContext.Provider value={context()}>
      <AdsbProvider>
        <SidebarStatus {...args}>
          <FlightQuickStatus />
        </SidebarStatus>
      </AdsbProvider>
    </TrackedFlightContext.Provider>
  );
}

type Heard = Omit<TransponderStatus, "flightId" | "seenAt" | "localFeedPort"> & { secondsAgo: number };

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

export const OnAFlightPage: Story = {
  render: onFlightPage(() => natTrackedFlight(natFlight())),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTitle("Live link to airline operations: Connected")).toHaveTextContent("AOC");
    await expect(canvas.getByText("ADS-B")).toBeVisible();
    await expect(canvas.queryByText("XPNDR")).toBeNull();
  },
};

export const WithTheGsxIntegration: Story = {
  render: onFlightPage(
    withTransponder({
      simulator: SimulatorConnection.Connected,
      gsx: GsxConnection.Connected,
      secondsAgo: 0,
    }),
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTitle("Live link to airline operations: Connected")).toBeVisible();
    await expect(canvas.getByTitle("Transponder on your PC: Online")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to your flight simulator: Connected")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to GSX: Connected")).toBeVisible();
  },
};

export const GsxNotFound: Story = {
  render: onFlightPage(
    withTransponder({
      simulator: SimulatorConnection.Disconnected,
      gsx: GsxConnection.Searching,
      secondsAgo: 0,
    }),
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTitle("Transponder’s link to your flight simulator: Disconnected")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to GSX: Not found")).toBeVisible();
  },
};

export const TransponderGoneQuiet: Story = {
  render: onFlightPage(
    withTransponder({
      simulator: SimulatorConnection.Connected,
      gsx: GsxConnection.Connected,
      secondsAgo: 120,
    }),
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTitle("Transponder on your PC: Offline")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to your flight simulator: Unknown")).toBeVisible();
    await expect(canvas.getByTitle("Transponder’s link to GSX: Unknown")).toBeVisible();
  },
};

export const TransponderNeverHeardFrom: Story = {
  render: onFlightPage(withTransponder(null)),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByTitle("Transponder on your PC: No signal")).toBeVisible();
  },
};

export const VersionOnly: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: "What’s new" })).toHaveAttribute("target", "_blank");
  },
};
