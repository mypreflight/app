import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirportLibrary } from "~/features/airport/components/Library/AirportLibrary";
import { LibraryFlightRole } from "~/features/airport/model/airportLibrary.model";
import { outlinesOf } from "../../fixtures/airports";
import {
  betweenFlightsAtNewYork,
  cruisingOverTheAtlantic,
  kennedy,
  libraryAirports,
  nearestTo,
  philadelphia,
  pinnedSnapshot,
  runwaysOf,
  standsOf,
} from "../../fixtures/airportsLibrary";
import { withApi } from "../../support/api";
import { atWidth, CARD_WIDTHS } from "../../support/frames";
import { pinning, withPinnedAirports } from "../../support/pins";

const meta = {
  title: "Library/Airports library/Page",
  component: AirportLibrary,
  decorators: [
    withPinnedAirports,
    withApi({
      airportService: { fetchNearest: nearestTo, fetchOutline: outlinesOf(libraryAirports) },
      runwayService: { fetchAll: runwaysOf },
      parkingPositionService: { fetchAllCached: standsOf },
    }),
    atWidth(1180),
  ],
  beforeEach: pinning([kennedy, philadelphia].map(pinnedSnapshot)),
  args: {
    airports: libraryAirports,
    place: betweenFlightsAtNewYork(),
    query: "",
    onQueryChange: fn(),
  },
  argTypes: {
    airports: { control: false, description: "Every airport in the library." },
    place: {
      control: false,
      description: "Where the pilot is and which flight leads the page: the current one, or between flights the next.",
    },
    query: { description: "What the pilot has typed, kept by the page so it survives the flight changing." },
    onQueryChange: { description: "Called with the new query." },
  },
  render: function Render(args) {
    const [query, setQuery] = useState(args.query);

    return (
      <AirportLibrary
        {...args}
        query={query}
        onQueryChange={(next) => {
          setQuery(next);
          args.onQueryChange(next);
        }}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        component: `
The pilot's Airports library. A sky band at the time of day where the pilot is holds the search. Below it, the
airports of the current flight, or between flights the next one, then the pinned airports and the ten airports
nearest the pilot. Searching replaces all three with the matches; clearing the search brings them back.
`,
      },
    },
  },
} satisfies Meta<typeof AirportLibrary>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BetweenFlights: Story = {
  parameters: { docs: { description: { story: "On the ground at JFK, with the next flight leaving from there." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Next flight" })).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Pinned" })).toBeVisible();
    await expect(await canvas.findByText("from JFK, where you are")).toBeVisible();
    await userEvent.type(canvas.getByRole("searchbox", { name: "Search airports" }), "kef");
    await expect(canvas.getByRole("heading", { name: "Matches" })).toBeVisible();
    await expect(canvas.queryByRole("heading", { name: "Pinned" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect(canvas.getByRole("heading", { name: "Nearest airports" })).toBeVisible();
  },
};

export const InFlight: Story = {
  args: { place: cruisingOverTheAtlantic() },
  parameters: { docs: { description: { story: "In cruise over the North Atlantic." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Your flight" })).toBeVisible();
    await expect(await canvas.findByText("from the aircraft, 51°26′N 047°17′W")).toBeVisible();
  },
};

export const WithoutAFlight: Story = {
  args: { place: { ...betweenFlightsAtNewYork(), flight: null } },
  beforeEach: pinning([]),
  parameters: { docs: { description: { story: "Between flights with nothing scheduled and nothing pinned." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("heading", { name: "Next flight" })).toBeNull();
    await expect(canvas.getByText(/Pin an airport from the list below/)).toBeVisible();
  },
};

export const Settling: Story = {
  args: {
    place: {
      anchor: null,
      locating: true,
      flight: null,
      flightRole: LibraryFlightRole.Current,
      loadingFlight: true,
      groundSince: null,
      skyTimezone: null,
    },
  },
  parameters: { docs: { description: { story: "While the current flight and the pilot's place load." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("heading", { name: "Find an airport" })).toBeVisible();
    await expect(canvasElement.querySelectorAll(".animate-pulse").length).toBeGreaterThan(2);
  },
};

export const OnAPhone: Story = {
  decorators: [atWidth(CARD_WIDTHS.phone)],
  parameters: { docs: { description: { story: "On a phone." } } },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText("from JFK, where you are")).toBeVisible();
  },
};
