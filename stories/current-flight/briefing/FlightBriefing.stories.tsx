import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { FlightBriefing } from "~/features/flight/components/Briefing/FlightBriefing";
import { FlightRecords } from "~/features/flight/components/Briefing/FlightRecords";
import { BriefingPhase } from "~/features/flight/model/briefingPhase.model";
import { pinnedSnapshot } from "../../fixtures/airportsLibrary";
import { briefingView, natApi, natFlight } from "../../fixtures/briefing";
import { withApi } from "../../support/api";
import { NAT_STATUSES, type NatArgs, onNatFlight } from "../../support/briefing";
import { atWidth } from "../../support/frames";
import { pinning } from "../../support/pins";
import { withShellSlots } from "../../support/shell";

type BriefingArgs = NatArgs & { phase: BriefingPhase | null };

function Briefing({ status, phase }: BriefingArgs) {
  const trackingView = briefingView(natFlight(status), phase);

  return (
    <>
      <FlightBriefing trackingView={trackingView} />
      <FlightRecords trackingView={trackingView} />
    </>
  );
}

const meta = {
  title: "Current flight/Briefing/Flight briefing",
  component: Briefing,
  decorators: [onNatFlight, withApi(natApi), withShellSlots, atWidth(1180)],
  beforeEach: pinning(natFlight().airports.map(pinnedSnapshot)),
  args: {
    status: FlightStatus.InCruise,
    reports: 3,
    phase: null,
  },
  argTypes: {
    status: { control: "select", options: NAT_STATUSES },
    reports: { control: { type: "range", min: 0, max: 6 } },
    phase: {
      control: "inline-radio",
      options: [null, ...Object.values(BriefingPhase)],
      description: "The phase named in the address; none follows the flight.",
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The whole Briefing view below the phase card: phase tabs, the phase heading with its documents and the phase page. From `md` up the flight's documents sit in the side menu's flight panel and its pinned airports and abnormal actions in the bottom bar, both drawn here beside and below the view; below `md` the records strip ends the page. Without a phase in the address it shows the phase the flight is in. LH82, seeded.",
      },
    },
  },
} satisfies Meta<typeof Briefing>;

export default meta;

type Story = StoryObj<typeof meta>;

function phaseTabs(canvasElement: HTMLElement) {
  return within(within(canvasElement).getByRole("navigation", { name: "Briefing phases" }));
}

export const InCruise: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const menu = within(canvas.getByRole("navigation", { name: "Flight menu" }));
    await expect(phaseTabs(canvasElement).getByRole("link", { current: "page" })).toHaveTextContent("Oceanic");
    await expect(await canvas.findByText("Position and fuel reports")).toBeVisible();
    await expect(menu.getByRole("link", { name: "Briefing" })).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("button", { name: "Declare emergency" })).toBeEnabled();
  },
};

export const AfterCheckIn: Story = {
  args: { status: FlightStatus.CheckedIn, reports: 0 },
  play: async ({ canvasElement }) => {
    await expect(phaseTabs(canvasElement).getByRole("link", { current: "page" })).toHaveTextContent("Preflight");
  },
};

export const ReadingTheArrivalEarly: Story = {
  args: { status: FlightStatus.CheckedIn, reports: 0, phase: BriefingPhase.Arrival },
};
