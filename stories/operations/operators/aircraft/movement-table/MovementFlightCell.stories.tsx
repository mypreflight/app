import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { MovementFlightCell } from "~/features/aircraft/components/Table/MovementFlightCell";
import { FlightServiceType, FlightStatus } from "~/features/flight/model/flight.model";
import { flightFixture } from "../../../../fixtures/flights";
import { atWidth } from "../../../../support/frames";

const meta = {
  title: "Operations/Operators/Aircraft/Movement table/Flight",
  component: MovementFlightCell,
  decorators: [atWidth(120)],
  args: { flight: flightFixture({ status: FlightStatus.Closed }) },
  argTypes: { flight: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "A flight's number over its captain. It leaves out the airline and the aircraft, which the page around it already names.",
      },
    },
  },
} satisfies Meta<typeof MovementFlightCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Passenger: Story = {};

export const CargoWithoutCaptain: Story = {
  args: {
    flight: Object.assign(flightFixture({ status: FlightStatus.Created, serviceType: FlightServiceType.Cargo }), {
      pilot: null,
    }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Cargo")).toBeVisible();
    await expect(canvas.getByText("No captain")).toBeVisible();
  },
};
