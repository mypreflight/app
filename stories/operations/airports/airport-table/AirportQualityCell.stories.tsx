import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AirportQualityCell } from "~/features/airport/components/Table/AirportQualityCell";
import { DataQuality } from "~/features/airport/model/airport.model";
import { onCard } from "../../../support/frames";

const meta = {
  title: "Operations/Airports/Airport table/Data quality",
  component: AirportQualityCell,
  decorators: [onCard],
  args: { quality: DataQuality.Low },
  parameters: {
    docs: {
      description: {
        component: "How far the airport's data has been worked through, in words and with the grade's icon.",
      },
    },
  },
} satisfies Meta<typeof AirportQualityCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Flagship: Story = {
  args: { quality: DataQuality.Flagship },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Flagship")).toBeVisible();
  },
};

export const High: Story = {
  args: { quality: DataQuality.High },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("High")).toBeVisible();
  },
};

export const Low: Story = {
  args: { quality: DataQuality.Low },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Low")).toBeVisible();
  },
};
