import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import type { FlightListLinks } from "~/features/flight/components/List/FlightListLinks";
import { StackedFlight } from "~/features/flight/components/Table/StackedFlight";
import { flightFixture } from "../../../fixtures/flights";
import { nextDayArrival } from "../../../fixtures/nextDayArrival";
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

export const ArrivingTheNextDay: Story = {
  args: { flight: nextDayArrival() },
  play: async ({ canvas, canvasElement }) => {
    const code = canvas.getByRole("link", { name: "JFK" }).getBoundingClientRect();
    const day = canvas.getByText("26DEC").getBoundingClientRect();
    const time = canvas.getByText(/^06:38/).getBoundingClientRect();
    await expect(day.top).toBeGreaterThanOrEqual(code.bottom);
    await expect(time.left).toBeGreaterThan(code.right);
    await expectPhonePageFits(canvasElement);
  },
};

export const ArrivingTheNextDayOnASmallPhone: Story = {
  ...ArrivingTheNextDay,
  decorators: [onPhonePage(296)],
};
