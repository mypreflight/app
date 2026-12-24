import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { DrawerAirportSheet } from "~/features/airport/components/Drawer/DrawerAirportSheet";
import { AirportBriefingsProvider } from "~/features/airport/hooks/useAirportBriefings";
import { UserRole } from "~/features/user/model/user.model";
import { airportBriefingApi } from "../../fixtures/airportBriefing";
import { pinnedSnapshot } from "../../fixtures/airportsLibrary";
import { frankfurtWeather } from "../../fixtures/briefing";
import { notamClosures } from "../../fixtures/closures";
import { flightFixture } from "../../fixtures/flights";
import { frankfurt } from "../../fixtures/frankfurt";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { pinning, withPinnedAirports } from "../../support/pins";

const inUse = (canvasElement: HTMLElement) => canvasElement.querySelectorAll(".rw-status--in-use").length;
const briefingApi = airportBriefingApi();

const flight = flightFixture();
const [boston] = flight.airports;

const sheetFrame: Decorator = (Story) => (
  <div className="airport-drawer h-[44rem] overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
    <Story />
  </div>
);

const withBriefings: Decorator = (Story) => (
  <AirportBriefingsProvider>
    <Story />
  </AirportBriefingsProvider>
);

const meta = {
  title: "App shell/Airport drawer/Airport sheet",
  component: DrawerAirportSheet,
  decorators: [
    withBriefings,
    sheetFrame,
    withPinnedAirports,
    signedInAs(UserRole.CabinCrew),
    withApi(airportBriefingApi(flight.airports)),
  ],
  beforeEach: pinning([frankfurt, boston].map(pinnedSnapshot)),
  args: { airport: pinnedSnapshot(frankfurt), flight: null, onUnpin: fn() },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: `
What the drawer shows for one airport. The header names the city and country, the airport's use on the pilot's
flight and its local time, with a link to the airport in the Airports library and the pin. Below it, three columns
on a wide screen: the weather, then the ATIS and NOTAMs, then the map. Narrower, the weather and the ATIS share one
scrolling column beside the map. The map's expand button widens it over the other columns.
`,
      },
    },
  },
} satisfies Meta<typeof DrawerAirportSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PinnedByThePilot: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Frankfurt, Germany" })).toBeVisible();
    await expect(await canvas.findByText("Information Kilo")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Unpin FRA" }));
    await expect(args.onUnpin).toHaveBeenCalled();
  },
};

export const OnTheFlight: Story = {
  args: { airport: pinnedSnapshot(boston), flight },
  parameters: {
    docs: {
      description: { story: "Boston, the departure airport of AA4912, with no weather or layout stored for it." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Departure airport of AA4912/)).toBeVisible();
    await expect(await canvas.findByText("No ATIS for this airport right now.")).toBeVisible();
  },
};

export const MapWidened: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Widen the map" }));
    await expect(canvas.queryByRole("region", { name: "Observation" })).toBeNull();
    await expect(canvas.getByRole("button", { name: "Narrow the map" })).toBeVisible();
  },
};

export const SwitchedAtis: Story = {
  decorators: [
    withBriefings,
    withApi({
      ...briefingApi,
      airportService: { ...briefingApi.airportService, fetchClosures: async () => notamClosures(null) },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "Real's arrival ATIS lands on 25R as well, so switching to it puts one more runway in use on the map.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText("Information Kilo");
    await waitFor(() => expect(inUse(canvasElement)).toBeGreaterThan(0));
    const before = inUse(canvasElement);
    await userEvent.click(
      within(canvas.getByRole("group", { name: "ATIS source" })).getByRole("button", { name: /Real/ }),
    );
    await waitFor(() => expect(inUse(canvasElement)).toBeGreaterThan(before));
  },
};

export const OldAtis: Story = {
  decorators: [
    withBriefings,
    withApi({
      ...briefingApi,
      airportService: { ...briefingApi.airportService, fetchWeather: async () => frankfurtWeather },
    }),
  ],
  parameters: {
    docs: {
      description: { story: "The ATIS is days old: its text stays, and the map marks only what the NOTAMs close." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/days old$/)).toBeVisible();
    await waitFor(() => expect(canvasElement.querySelector(".rw-surface--closed")).not.toBeNull());
    await expect(inUse(canvasElement)).toBe(0);
  },
};
