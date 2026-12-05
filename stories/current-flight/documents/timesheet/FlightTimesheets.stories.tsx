import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { FlightTimesheets } from "~/features/flight/components/Overview/FlightTimesheets";
import { NAT_STATUSES, type NatArgs, onNatFlight } from "../../../support/briefing";
import { atWidth } from "../../../support/frames";

const meta = {
  title: "Current flight/Documents/Timesheet/Timesheets",
  component: FlightTimesheets,
  decorators: [onNatFlight, atWidth(640)],
  args: { status: FlightStatus.InCruise, reports: 0 } as NatArgs,
  argTypes: {
    status: { control: "select", options: NAT_STATUSES },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The four timesheets of the Timesheet document: scheduled, estimated, predicted from the FMC and actual. Report predicted times appears while there is an event left to predict.",
      },
    },
  },
} satisfies Meta<typeof FlightTimesheets>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InCruise: Story = {
  play: async ({ canvasElement }) => {
    const scheduled = within(canvasElement).getByText("Scheduled timesheet").closest("section") as HTMLElement;
    const minutes = (label: string) => {
      const [hours, mins] = (within(scheduled).getByText(label).nextElementSibling?.textContent ?? "").split(":");

      return Number(hours) * 60 + Number.parseInt(mins, 10);
    };
    const gap = (from: string, to: string) => (minutes(to) - minutes(from) + 1440) % 1440;

    await expect(gap("OUT", "OFF")).toBe(20);
    await expect(gap("OFF", "ON")).toBe(470);
    await expect(gap("ON", "IN")).toBe(15);
  },
};

export const AfterCheckIn: Story = {
  args: { status: FlightStatus.CheckedIn } as NatArgs,
};
