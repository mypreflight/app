import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { FlightDateCell } from "~/features/flight/components/Table/Cell/FlightDateCell";
import { flightFixture } from "../../../fixtures/flights";
import { atWidth, onCard } from "../../../support/frames";

const meta = {
  title: "Operations/Flight/Flight table/Date",
  component: FlightDateCell,
  decorators: [atWidth(140), onCard],
  args: { flight: flightFixture(), isUnderItsDay: true },
  argTypes: { flight: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The scheduled off-block in UTC. Under a day heading it is the time alone; with the headings off it leads with the date.",
      },
    },
  },
} satisfies Meta<typeof FlightDateCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const UnderItsDay: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("scheduled")).toBeVisible();
    await expect(canvas.queryByText(/\d{2}[A-Z]{3}/)).toBeNull();
  },
};

export const WithoutDayHeadings: Story = {
  args: { isUnderItsDay: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^\d{2}[A-Z]{3}/)).toBeVisible();
    await expect(canvas.queryByText("scheduled")).toBeNull();
  },
};
