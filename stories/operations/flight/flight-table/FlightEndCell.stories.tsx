import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import type { FlightListLinks } from "~/features/flight/components/List/FlightListLinks";
import { FlightEndCell } from "~/features/flight/components/Table/Cell/FlightEndCell";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { flightFixture } from "../../../fixtures/flights";
import { nextDayArrival } from "../../../fixtures/nextDayArrival";
import { atWidth, onCard } from "../../../support/frames";

const links: FlightListLinks = {
  flight: ({ id }) => `/flights/${id}/overview`,
  aircraft: ({ aircraft }) => `/aircraft/${aircraft.id}`,
  operator: ({ operator }) => `/operators/${operator.id}`,
  airport: (id) => `/airports/${id}`,
};

const meta = {
  title: "Operations/Flight/Flight table/Airport and time",
  component: FlightEndCell,
  decorators: [atWidth(200), onCard],
  args: { flight: flightFixture(), end: "departure", links },
  argTypes: { flight: { control: false }, links: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "An airport and the best time known there: actual, estimated or scheduled, with the minutes it differs from the schedule. An arrival on another day than the departure names the day.",
      },
    },
  },
} satisfies Meta<typeof FlightEndCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scheduled: Story = {
  args: { flight: flightFixture({ status: FlightStatus.Ready }) },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("link", { name: args.flight.departureAirport.iataCode })).toHaveAttribute(
      "href",
      `/airports/${args.flight.departureAirport.id}`,
    );
    await expect(canvas.queryByText("minutes")).toBeNull();
  },
};

export const LeftLate: Story = {
  args: { flight: flightFixture({ status: FlightStatus.InCruise, delayMinutes: 25 }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/\+25/)).toBeVisible();
  },
};

export const ArrivedEarly: Story = {
  args: { end: "arrival", flight: flightFixture({ status: FlightStatus.OnBlock, blockDeltaMinutes: -7 }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/−7/)).toBeVisible();
  },
};

export const ArrivingTheNextDay: Story = {
  args: { end: "arrival", flight: nextDayArrival() },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("26DEC")).toBeVisible();
    await expect(canvas.getByText(/\+10/)).toBeVisible();
  },
};
