import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AirportNameCell } from "~/features/airport/components/Table/AirportNameCell";
import { outlinesOf, settledAirport } from "../../../fixtures/airports";
import { boston } from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { atWidth, onCard } from "../../../support/frames";

const meta = {
  title: "Operations/Airports/Airport table/Airport",
  component: AirportNameCell,
  decorators: [withApi({ airportService: { fetchOutline: outlinesOf([boston]) } }), atWidth(280), onCard],
  args: { airport: settledAirport(boston) },
  argTypes: { airport: { control: false } },
  parameters: {
    docs: { description: { component: "The airport's name over its IATA and ICAO codes, beside its outline." } },
  },
} satisfies Meta<typeof AirportNameCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Named: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: boston.name })).toHaveAttribute("href", `/airports/${boston.id}`);
    await expect(canvas.getByText("BOS KBOS")).toBeVisible();
  },
};
