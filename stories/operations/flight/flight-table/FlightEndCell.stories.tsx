import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import type { FlightListLinks } from "~/features/flight/components/List/FlightListLinks";
import { FlightEndCell } from "~/features/flight/components/Table/Cell/FlightEndCell";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { flightFixture } from "../../../fixtures/flights";
import { nextDayArrival } from "../../../fixtures/nextDayArrival";
import { atWidth, onCard } from "../../../support/frames";

const links: FlightListLinks = {
  flight: ({ id }) => `/flights/${id}/overview`,
  aircraft: ({ aircraft }) => `/aircraft/${aircraft.id}`,
  operator: ({ operator }) => `/operators/${operator.id}`,
  airport: (id) => `/airports/${id}`,
};

const PHONE = { viewport: { value: "mobile1", isRotated: false } };

function arrivedTheNextDay(): Flight {
  const flight = nextDayArrival();
  const { scheduled, estimated } = flight.timesheet;

  return Object.assign(flight, {
    status: FlightStatus.OnBlock,
    timesheet: { scheduled, estimated, actual: estimated },
  });
}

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
          "An airport and the best time known there: actual, estimated or scheduled, with the minutes it differs from the schedule. On a phone those minutes stand without the word actual, which stays for screen readers; an estimate keeps its word. An arrival on another day than the departure names the day.",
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

export const ArrivedTheNextDayOnAPhone: Story = {
  args: { end: "arrival", flight: arrivedTheNextDay() },
  decorators: [atWidth(125)],
  globals: PHONE,
  play: async ({ canvas }) => {
    const day = canvas.getByText("26DEC").getBoundingClientRect();
    const delay = canvas.getByText(/\+10/).getBoundingClientRect();

    await expect(Math.abs(day.top - delay.top)).toBeLessThan(4);
    await expect(canvas.getByText("actual").getBoundingClientRect().width).toBeLessThanOrEqual(1);
  },
};

export const EstimatedOnAPhone: Story = {
  args: { end: "arrival", flight: nextDayArrival() },
  globals: PHONE,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("est.").getBoundingClientRect().width).toBeGreaterThan(1);
  },
};
