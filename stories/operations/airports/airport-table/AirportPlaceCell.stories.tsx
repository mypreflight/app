import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AirportPlaceCell } from "~/features/airport/components/Table/AirportPlaceCell";
import { boston } from "../../../fixtures/fleet";
import { atWidth, onCard } from "../../../support/frames";

const meta = {
  title: "Operations/Airports/Airport table/Country",
  component: AirportPlaceCell,
  decorators: [atWidth(200), onCard],
  args: { airport: boston },
  argTypes: { airport: { control: false } },
  parameters: { docs: { description: { component: "The city over the country and its flag." } } },
} satisfies Meta<typeof AirportPlaceCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CityAndCountry: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText(boston.city.name)).toBeVisible();
    await expect(canvas.getByText(boston.country.name)).toBeVisible();
  },
};
