import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import type { FlightListLinks } from "~/features/flight/components/List/FlightListLinks";
import { StackedFlight } from "~/features/flight/components/Table/StackedFlight";
import { flightFixture } from "../../../fixtures/flights";
import { expectPhonePageFits, onPhonePage } from "../../../support/frames";

const links: FlightListLinks = {
  flight: ({ id }) => `/flights/${id}/overview`,
  aircraft: ({ aircraft }) => `/aircraft/${aircraft.id}`,
  operator: ({ operator }) => `/operators/${operator.id}`,
  airport: (id) => `/airports/${id}`,
};

const meta = {
  title: "Operations/Flight/Flight table/Phone entry",
  component: StackedFlight,
  decorators: [onPhonePage(366)],
  args: { flight: flightFixture(), links, isUnderItsDay: true },
  argTypes: { flight: { control: false }, links: { control: false } },
  parameters: {
    docs: {
      description: {
        component: "A flight where the table is too narrow for columns: everything a row says, as an entry of its own.",
      },
    },
  },
} satisfies Meta<typeof StackedFlight>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnAPhone: Story = {
  play: async ({ args, canvas, canvasElement }) => {
    const { departureAirport, destinationAirport, flightNumber } = args.flight;
    for (const name of [flightNumber, departureAirport.iataCode, destinationAirport.iataCode]) {
      await expect(canvas.getByRole("link", { name })).toBeVisible();
    }
    await expectPhonePageFits(canvasElement);
  },
};
