import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { FlightRecords } from "~/features/flight/components/Briefing/FlightRecords";
import { BriefingDocument } from "~/features/flight/model/briefingPhase.model";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { UserRole } from "~/features/user/model/user.model";
import { briefingView, natApi, natCaptain, natFlight, trackingMapView } from "../../fixtures/briefing";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { NAT_STATUSES, type NatArgs, onNatFlight } from "../../support/briefing";
import { pinning } from "../../support/pins";
import { withShellSlots } from "../../support/shell";

type RecordsArgs = NatArgs & { view: TrackingView; document: BriefingDocument | null };

function Records({ status, view, document }: RecordsArgs) {
  const flight = natFlight(status);
  const trackingView = view === TrackingView.Tracking ? trackingMapView(flight, document) : briefingView(flight);

  return <FlightRecords trackingView={{ ...trackingView, document }} />;
}

function menu(canvasElement: HTMLElement) {
  return within(within(canvasElement).getByRole("navigation", { name: "Flight menu" }));
}

const meta = {
  title: "Current flight/Records/Flight records",
  component: Records,
  decorators: [onNatFlight, withApi(natApi), withShellSlots, signedInAs(UserRole.CabinCrew, natCaptain.id)],
  beforeEach: pinning([]),
  args: {
    status: FlightStatus.InCruise,
    reports: 0,
    captain: natCaptain,
    view: TrackingView.Tracking,
    document: null,
  },
  argTypes: {
    status: { control: "select", options: NAT_STATUSES },
    captain: { control: false },
    view: { control: "inline-radio", options: Object.values(TrackingView) },
    document: { control: "select", options: [null, ...Object.values(BriefingDocument)] },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Where the flight page puts its documents and abnormal actions, on both views. From `md` up the documents go to the side menu's flight panel (`FlightMenu`, drawn here on the left) and the pinned airports with Declare emergency and Report diversion to the bottom bar (`FlightBottomBar`, below); below `md` everything ends the page as the records strip. A document opens in the side panel over the view the pilot is on, so the Tracking map stays behind the timesheet. LH82, seeded, with the signed-in pilot as its captain.",
      },
    },
  },
} satisfies Meta<typeof Records>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnTheTrackingMap: Story = {
  parameters: {
    docs: { description: { story: "In cruise on the Tracking view, with no airport pinned yet." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(menu(canvasElement).getByRole("link", { name: "Tracking" })).toHaveAttribute("aria-current", "page");
    await expect(menu(canvasElement).getByRole("link", { name: "Timesheet" })).toHaveAttribute(
      "href",
      expect.stringMatching(/\/tracking\?document=timesheet$/),
    );
    await expect(canvas.getByRole("button", { name: "Declare emergency" })).toBeEnabled();
    await expect(canvas.getByText("Airports you pin show here.")).toBeVisible();
  },
};

export const BeforeOffBlock: Story = {
  args: { status: FlightStatus.CheckedIn },
  parameters: { docs: { description: { story: "Checked in: the abnormal actions wait for off-block." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Declare emergency" })).toBeDisabled();
  },
};

export const TimesheetOpenOverTheMap: Story = {
  args: { document: BriefingDocument.Timesheet },
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 640 },
      description: { story: "The timesheet is open: its row is the current one and the side panel shows it." },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement.ownerDocument.body).findByRole("dialog")).toBeVisible();
    await expect(menu(canvasElement).getByRole("link", { name: "Timesheet" })).toHaveAttribute("aria-current", "page");
    await expect(menu(canvasElement).getByRole("link", { name: "Tracking" })).not.toHaveAttribute("aria-current");
  },
};

export const CancellingInCruise: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The captain cancels the flight from the end of the flight panel; in cruise the modal offers a diversion instead.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(menu(canvasElement).getByRole("button", { name: "Cancel flight" }));
    const dialog = within(await within(canvasElement.ownerDocument.body).findByRole("dialog"));
    await waitFor(() => expect(dialog.getByRole("radio", { name: /^Fly it again/ })).toBeVisible(), { timeout: 3000 });
    await expect(dialog.getByRole("button", { name: "Report diversion" })).toBeVisible();
  },
};

export const OnAPhone: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  parameters: {
    docs: {
      description: {
        story:
          "Below `md` there is no side menu or bottom bar, so the records strip ends the page with every document.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const strip = within(canvas.getByRole("region", { name: "On board, records and abnormal situations" }));
    await expect(strip.getByRole("link", { name: "Timesheet" })).toBeVisible();
    await expect(strip.getByRole("button", { name: "Cancel flight" })).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Pinned airports and abnormal situations" })).toBeNull();
  },
};
