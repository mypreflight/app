import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { FlightTopBar } from "~/features/flight/components/Dashboard/Tracking/Header/FlightTopBar";
import type { OceanicEntry } from "~/features/flight/model/oceanicEntry.model";
import { flightFixture, type RouteFixture } from "../fixtures/flights";

type TopBarArgs = {
  route: RouteFixture;
  status: FlightStatus;
  diverted: boolean;
  minutesToEntry: number | null;
};

const NOW = new Date("2026-01-07T12:00:00Z");

function entryIn(minutes: number): OceanicEntry {
  const at = new Date(NOW.getTime() + minutes * 60_000);

  return { fix: "MALOT", at, planned: at, isSetByPilot: false };
}

const meta = {
  title: "Current flight/Top bar",
  render: ({ route, status, diverted, minutesToEntry }) => {
    const flight = flightFixture({ route, status });

    return (
      <div className="flex items-center gap-5 rounded-2xl bg-white px-4 py-2 dark:bg-gray-900">
        <FlightTopBar
          flight={flight}
          diverted={diverted}
          entry={minutesToEntry === null ? null : entryIn(minutesToEntry)}
          now={NOW}
        />
      </div>
    );
  },
  args: {
    route: "nat",
    status: FlightStatus.InCruise,
    diverted: false,
    minutesToEntry: null,
  },
  argTypes: {
    route: { control: "inline-radio", options: ["short", "longHaul", "nat"] },
    status: { control: "select", options: Object.values(FlightStatus) },
    diverted: { description: "Strikes the destination when a diversion has been reported." },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The flight's identity on one line in the app's top bar: fin, flight number, airport pair, cities with the block time, and registration with the airframe. The flight's views are rows of the side menu's flight panel, so the bar carries no switch. On a flight that crosses an ocean the time of entry stays at its end until the flight has entered. Below `md` the page keeps its own header, switch included.",
      },
    },
  },
} satisfies Meta<TopBarArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InCruise: Story = {
  parameters: { docs: { description: { story: "LH82 over the Atlantic." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "LH82" })).toBeVisible();
    await expect(canvas.queryByRole("navigation", { name: "Tracking view" })).toBeNull();
  },
};

export const BeforeAnOceanicCrossing: Story = {
  args: { minutesToEntry: 84 },
  parameters: {
    docs: { description: { story: "The time of entry in large figures with the countdown under it, on every view." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Oceanic entry, MALOT")).toBeVisible();
    await expect(canvas.getByText("13:24")).toBeVisible();
    await expect(canvas.getByText("in 1h 24m")).toBeVisible();
  },
};

export const BeforeDeparture: Story = {
  args: { status: FlightStatus.CheckedIn },
  parameters: { docs: { description: { story: "Checked in, with the block time still planned." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByTitle("Block time")).toBeVisible();
  },
};

export const Diverted: Story = {
  args: { diverted: true },
  parameters: { docs: { description: { story: "A diversion is on record, so the destination is struck." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByText("JFK")[0]).toHaveClass("line-through");
  },
};
