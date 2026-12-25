import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { FlightCaptainCell } from "~/features/flight/components/Table/Cell/FlightCaptainCell";
import { alanDoe } from "../../../fixtures/fleet";
import { flightFixture } from "../../../fixtures/flights";
import { atWidth, onCard } from "../../../support/frames";

const pilot = { id: alanDoe.id, name: alanDoe.name, pilotLicenseId: "UK-34560", totalFlightTime: 5400 };

const meta = {
  title: "Operations/Flight/Flight table/Captain",
  component: FlightCaptainCell,
  decorators: [atWidth(220), onCard],
  args: { flight: Object.assign(flightFixture(), { pilot }) },
  argTypes: { flight: { control: false } },
  parameters: {
    docs: {
      description: {
        component: "Who flies it: the captain's name over the licence ID, or that nobody is assigned yet.",
      },
    },
  },
} satisfies Meta<typeof FlightCaptainCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Captained: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Alan Doe")).toBeVisible();
    await expect(canvas.getByText("UK-34560")).toBeVisible();
  },
};

export const NoCaptain: Story = {
  args: { flight: Object.assign(flightFixture(), { pilot: null }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No captain")).toBeVisible();
  },
};
