import type { Meta, StoryObj } from "@storybook/react-vite";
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
      { document: BriefingDocument.Fuel, label: "Fuel plan", href: "#fuel" },
    ],
    records: [
      { document: BriefingDocument.Timesheet, label: "Timesheet", href: "#timesheet" },
      { document: BriefingDocument.Activity, label: "Activity log", href: "#activity" },
      { document: BriefingDocument.Delay, label: "Delay report", href: "#delay" },
    ],
    canDeclareEmergency: true,
    canReportDiversion: true,
    onDeclareEmergency: fn(),
    onReportDiversion: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "The flight page's bottom bar on both views from `md` up, and the end of the page below it: the panels for who and what is on board and the fuel plan, the flight's records, and the two abnormal actions. Declare emergency and Report diversion open today's forms, and only between off-block and on-block.",
      },
    },
  },
} satisfies Meta<typeof BriefingRecordsStrip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InFlight: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Declare emergency" }));
    await expect(args.onDeclareEmergency).toHaveBeenCalled();
  },
};

export const BeforeOffBlock: Story = {
  args: { canDeclareEmergency: false, canReportDiversion: false },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Report diversion" })).toBeDisabled();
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
