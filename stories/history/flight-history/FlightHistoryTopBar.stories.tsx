import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { FlightHistoryTopBar } from "~/features/flight/components/Dashboard/History/Header/FlightHistoryTopBar";
import { HistoryView } from "~/features/flight/model/historyView.model";
import { historyFlightPath } from "~/features/flight/model/mapper/historyView.mapper";
import { flightFixture, type RouteFixture } from "../../fixtures/flights";
import { atWidth } from "../../support/frames";

type TopBarArgs = {
  route: RouteFixture;
  diverted: boolean;
  cancelled: boolean;
  view: HistoryView;
};

const meta = {
  title: "History/Flight history/Top bar",
  render: ({ route, diverted, cancelled, view }) => {
    const status = cancelled ? FlightStatus.Cancelled : FlightStatus.Closed;
    const flight = flightFixture({ route, status, delayMinutes: 30 });
    const views = [
      { key: HistoryView.History, label: "History", to: historyFlightPath(flight.id) },
      { key: HistoryView.Debrief, label: "Debrief", to: historyFlightPath(flight.id, HistoryView.Debrief) },
      { key: HistoryView.Documents, label: "Documents", to: historyFlightPath(flight.id, HistoryView.Documents) },
    ];

    return (
      <div className="flex items-center gap-5 rounded-2xl bg-white px-4 py-2 dark:bg-gray-900">
        <FlightHistoryTopBar flight={flight} diverted={diverted} views={views} activeView={view} />
      </div>
    );
  },
  args: {
    route: "longHaul",
    diverted: false,
    cancelled: false,
    view: HistoryView.History,
  },
  argTypes: {
    route: { control: "inline-radio", options: ["short", "longHaul", "nat"] },
    diverted: { description: "Strikes the destination when the flight was diverted." },
    view: { control: "inline-radio", options: Object.values(HistoryView) },
    cancelled: { description: "Shows a cancelled flight, dated by when it was planned to fly." },
  },
  parameters: {
    docs: {
      description: {
        component:
          "A past flight's identity in the app's top bar: a link back to Flight history, the flight's fin, number, airport pair, cities and registration with the airframe, then the date it was flown (or, for a cancelled flight, planned), the status badge and the History, Debrief and Documents switch. The cities drop out when the line runs short of room, since the airport pair already names the route, and on the Debrief, whose header names them. Below `md` the page keeps its own header instead.",
      },
    },
  },
} satisfies Meta<TopBarArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Diverted: Story = {
  args: { diverted: true },
};

export const OnTheDebrief: Story = {
  args: { view: HistoryView.Debrief },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(canvas.queryByText("Hong Kong")).toBeNull();
  },
};

export const Narrow: Story = {
  decorators: [atWidth(980)],
  parameters: {
    docs: { description: { story: "At a laptop's width the cities give way so the line stays on one row." } },
  },
};

export const Cancelled: Story = {
  args: { cancelled: true },
  parameters: {
    docs: { description: { story: "A cancelled flight never flew, so its date reads Planned." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Planned")).toBeVisible();
    await expect(canvas.queryByText("Flown")).toBeNull();
  },
};
