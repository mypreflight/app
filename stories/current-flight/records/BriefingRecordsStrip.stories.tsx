import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { BriefingRecordsStrip } from "~/features/flight/components/Briefing/BriefingRecordsStrip";
import { BriefingDocument } from "~/features/flight/model/briefingPhase.model";

const meta = {
  title: "Current flight/Records/Records strip",
  component: BriefingRecordsStrip,
  args: {
    onBoard: [
      { document: BriefingDocument.Crew, label: "Crew", href: "#crew" },
      { document: BriefingDocument.Pil, label: "Passengers", href: "#pil" },
      { document: BriefingDocument.Cargo, label: "Cargo", href: "#cargo" },
      { document: BriefingDocument.Fuel, label: "Fuel", href: "#fuel" },
    ],
    records: [
      { document: BriefingDocument.Timesheet, label: "Timesheet", href: "#timesheet" },
      { document: BriefingDocument.Activity, label: "Activity log", href: "#activity" },
      { document: BriefingDocument.Delay, label: "Delay report", href: "#delay" },
    ],
    canDeclareEmergency: true,
    canReportDiversion: true,
    mayCancelFlight: true,
    canCancelFlight: true,
    onDeclareEmergency: fn(),
    onReportDiversion: fn(),
    onCancelFlight: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "The flight page's bottom bar on both views from `md` up, and the end of the page below it: the panels for who and what is on board and the fuel plan, the flight's records, and the actions for when a flight doesn't go to plan. Declare emergency and Report diversion open today's forms, and only between off-block and on-block. Cancel flight shows only to the captain and Operations, and opens from check-in until landing.",
      },
    },
  },
} satisfies Meta<typeof BriefingRecordsStrip>;

export default meta;

type Story = StoryObj<typeof meta>;

const atLaptopBarWidth: Decorator = (Story) => (
  <div style={{ width: 1144 }}>
    <Story />
  </div>
);

export const InFlight: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Declare emergency" }));
    await expect(args.onDeclareEmergency).toHaveBeenCalled();
  },
};

export const BeforeOffBlock: Story = {
  args: { canDeclareEmergency: false, canReportDiversion: false },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Report diversion" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Cancel flight" }));
    await expect(args.onCancelFlight).toHaveBeenCalled();
  },
};

export const AfterLanding: Story = {
  args: { canDeclareEmergency: false, canReportDiversion: false, canCancelFlight: false },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Cancel flight" })).toBeDisabled();
  },
};

export const ForAnotherPilot: Story = {
  args: { mayCancelFlight: false },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button", { name: "Cancel flight" })).toBeNull();
  },
};

export const WithAnEmergencyOnRecord: Story = {
  args: {
    records: [
      { document: BriefingDocument.Timesheet, label: "Timesheet", href: "#timesheet" },
      { document: BriefingDocument.Activity, label: "Activity log", href: "#activity" },
      { document: BriefingDocument.Delay, label: "Delay report", href: "#delay" },
      { document: BriefingDocument.Emergencies, label: "Emergencies and diversions", href: "#emergencies" },
    ],
    canDeclareEmergency: false,
  },
};

export const OnALaptop: Story = {
  decorators: [atLaptopBarWidth],
  parameters: {
    docs: {
      description: {
        story:
          "The bar at 1,440 px with the sidebar open, 1,144 px wide. While the bar is 65rem to 74rem wide, the On board and Records labels are read out but not shown, so the documents and all three actions keep to one row. Narrower, the bar wraps with its labels; wider, it has room for them.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const controls = [...canvas.getAllByRole("link"), ...canvas.getAllByRole("button")];
    const rows = new Set(controls.map((control) => Math.round(control.getBoundingClientRect().top)));
    await expect(rows.size).toBe(1);
    await expect(canvas.getByText("On board")).toBeInTheDocument();
    await expect(canvas.getByText("Records")).toBeInTheDocument();
  },
};
