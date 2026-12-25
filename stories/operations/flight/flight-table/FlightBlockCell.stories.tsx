import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { FlightBlockCell } from "~/features/flight/components/Table/Cell/FlightBlockCell";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { flightFixture } from "../../../fixtures/flights";
import { atWidth, onCard } from "../../../support/frames";

const meta = {
  title: "Operations/Flight/Flight table/Block time",
  component: FlightBlockCell,
  decorators: [atWidth(120), onCard],
  args: { flight: flightFixture() },
  argTypes: { flight: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The block time under a line that fills as the flight moves through its phases, with an aircraft on it while the flight is under way.",
      },
    },
  },
} satisfies Meta<typeof FlightBlockCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BeforeDeparture: Story = {
  args: { flight: flightFixture({ status: FlightStatus.Ready }) },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText(/^\d+:\d{2}$/)).toBeVisible();
    await expect(canvasElement.querySelector("svg")).toBeNull();
  },
};

export const InTheAir: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeVisible();
  },
};

export const Arrived: Story = {
  args: { flight: flightFixture({ status: FlightStatus.OnBlock }) },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("svg")).toBeNull();
    await expect(canvasElement.querySelector<HTMLElement>("[style]")?.style.width).not.toBe("0%");
  },
};
