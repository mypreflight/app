import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { BriefingRecordsStrip } from "~/features/flight/components/Briefing/BriefingRecordsStrip";
import { BriefingDocument } from "~/features/flight/model/briefingDocument.model";

const ON_CRUISE = "/track/0f8a2c4e-5b1d-4e7a-9c3f-6d2b8e1a4c70/cruise?document=";
const onCancel = fn();

const meta = {
  title: "Current flight/Records/Records strip",
  component: BriefingRecordsStrip,
  globals: { viewport: { value: "mobile1", isRotated: false } },
  args: {
    plan: [
      { document: BriefingDocument.Ofp, label: "OFP", href: `${ON_CRUISE}ofp` },
      { document: BriefingDocument.NavLog, label: "Nav log", href: `${ON_CRUISE}nav-log` },
    ],
    onBoard: [
      { document: BriefingDocument.Crew, label: "Crew", href: `${ON_CRUISE}crew` },
      { document: BriefingDocument.Pil, label: "Passengers", href: `${ON_CRUISE}pil` },
      { document: BriefingDocument.Cargo, label: "Cargo", href: `${ON_CRUISE}cargo` },
      { document: BriefingDocument.Fuel, label: "Fuel", href: `${ON_CRUISE}fuel` },
    ],
    records: [
      { document: BriefingDocument.Timesheet, label: "Timesheet", href: `${ON_CRUISE}timesheet` },
      { document: BriefingDocument.Activity, label: "Activity log", href: `${ON_CRUISE}activity` },
      { document: BriefingDocument.Delay, label: "Delay report", href: `${ON_CRUISE}delay` },
    ],
    canDeclareEmergency: true,
    canReportDiversion: true,
    onDeclareEmergency: fn(),
    onReportDiversion: fn(),
    cancel: { isPossible: true, onCancel },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The end of the flight page on a phone, below `md`, where there is no side menu or bottom bar: the plan, the documents for who and what is on board and the fuel plan, the flight's records, and the actions for when a flight doesn't go to plan (`AbnormalActions`). From `md` up the documents live in the side menu's flight panel and the actions in the bottom bar beside the pinned airports. Cancel flight shows only to the captain and Operations.",
      },
    },
  },
} satisfies Meta<typeof BriefingRecordsStrip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InFlight: Story = {
  parameters: { docs: { description: { story: "Between off-block and on-block every action is open." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link", { name: "Timesheet" })).toHaveAttribute("href", `${ON_CRUISE}timesheet`);
    await expect(canvas.getByText("Plan")).toBeVisible();
    await expect(canvas.getByText("On board")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Declare emergency" }));
    await expect(args.onDeclareEmergency).toHaveBeenCalled();
  },
};

export const BeforeOffBlock: Story = {
  args: { canDeclareEmergency: false, canReportDiversion: false },
  parameters: {
    docs: { description: { story: "Checked in, not yet off-block: only Cancel flight is open." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Report diversion" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Cancel flight" }));
    await expect(onCancel).toHaveBeenCalled();
  },
};

export const AfterLanding: Story = {
  args: { canDeclareEmergency: false, canReportDiversion: false, cancel: { isPossible: false, onCancel } },
  parameters: { docs: { description: { story: "After landing nothing can be declared, reported or cancelled." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Cancel flight" })).toBeDisabled();
  },
};

export const ForAnotherPilot: Story = {
  args: { cancel: null },
  parameters: {
    docs: { description: { story: "A pilot who isn't the captain gets no Cancel flight at all." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button", { name: "Cancel flight" })).toBeNull();
  },
};

export const WithAnEmergencyOnRecord: Story = {
  args: {
    records: [
      { document: BriefingDocument.Timesheet, label: "Timesheet", href: `${ON_CRUISE}timesheet` },
      { document: BriefingDocument.Activity, label: "Activity log", href: `${ON_CRUISE}activity` },
      { document: BriefingDocument.Delay, label: "Delay report", href: `${ON_CRUISE}delay` },
      {
        document: BriefingDocument.Emergencies,
        label: "Emergencies and diversions",
        href: `${ON_CRUISE}emergencies`,
      },
    ],
    canDeclareEmergency: false,
  },
  parameters: {
    docs: {
      description: { story: "Once an emergency or a diversion is on record, the records gain their document." },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: "Emergencies and diversions" })).toBeVisible();
  },
};
