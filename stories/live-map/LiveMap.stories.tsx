import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { MapSettingsProvider } from "~/app-state/useMapSettings";
import type { Airport } from "~/features/airport";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { LiveMapStage } from "~/features/live-map/components/LiveMapStage";
import {
  type AirportLayout,
  AirportLayoutState,
  LiveFeedState,
  type LiveFlight,
  type LiveFlightDetail,
  type RecentFlight,
} from "~/features/live-map/model/liveMap.model";
import {
  busyLiveFlights,
  EMPTY_AIRPORT_LAYOUT,
  FRANKFURT_OUTLINE,
  frankfurtLayout,
  LIVE_AIRPORTS,
  LIVE_FLIGHTS,
  LOADING_LIVE_FLIGHT_DETAIL,
  loadedLiveFlightDetail,
  RECENT_FLIGHTS,
  WARSAW_TAXIING_FLIGHT,
  warsawLayout,
} from "../fixtures/liveMap";
import { warsawAirport } from "../fixtures/warsawAirportMap";

const RECEIVED_AT = Date.now() - 4_000;

const AA4912_ID = "2d1c92f6-8ed1-4921-9a70-f71b1ed2e72d";

const OUTLINES: ReadonlyMap<string, Airport> = new Map([[FRANKFURT_OUTLINE.id, FRANKFURT_OUTLINE]]);

const LAYOUTS: Record<string, AirportLayout> = {
  [FRANKFURT_OUTLINE.id]: frankfurtLayout(),
  [warsawAirport.id]: warsawLayout(),
};

function layoutOf(airportId: string): AirportLayout {
  return LAYOUTS[airportId] ?? EMPTY_AIRPORT_LAYOUT;
}

type Props = {
  flights: LiveFlight[] | null;
  state: LiveFeedState;
  airports: AirportMarker[];
  details: Record<string, LiveFlightDetail>;
  recentFlights: RecentFlight[];
};

function LiveMap({ flights, state, airports, details, recentFlights }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [layouts, setLayouts] = useState<ReadonlyMap<string, AirportLayout>>(new Map());
  const showLayout = (airportId: string) =>
    setLayouts((current) => new Map(current).set(airportId, layoutOf(airportId)));
  const hideLayout = (airportId: string) =>
    setLayouts((current) => {
      const known = current.get(airportId);
      return known === undefined
        ? current
        : new Map(current).set(airportId, { ...known, state: AirportLayoutState.Hidden });
    });
  const feed = flights === null ? null : { flights, receivedAt: RECEIVED_AT };
  const detail = selectedId === null ? null : (details[selectedId] ?? LOADING_LIVE_FLIGHT_DETAIL);

  return (
    <MapSettingsProvider>
      <div className="h-[46rem] overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        <LiveMapStage
          feed={feed}
          state={state}
          airports={airports}
          detail={detail}
          recentFlights={recentFlights}
          airportOutlines={OUTLINES}
          airportLayouts={layouts}
          onSelectedFlightChange={setSelectedId}
          onOutlinesWanted={() => {}}
          onShowAirportLayout={showLayout}
          onHideAirportLayout={hideLayout}
        />
      </div>
    </MapSettingsProvider>
  );
}

const meta = {
  title: "Live map/Live map",
  component: LiveMap,
  args: {
    flights: LIVE_FLIGHTS,
    state: LiveFeedState.Ready,
    airports: LIVE_AIRPORTS,
    details: { [AA4912_ID]: loadedLiveFlightDetail() },
    recentFlights: RECENT_FLIGHTS,
  },
  argTypes: {
    flights: { control: false },
    recentFlights: { control: false },
    airports: { control: false },
    details: { control: false },
    state: { control: "inline-radio", options: Object.values(LiveFeedState) },
  },
  parameters: {
    docs: {
      description: {
        component: `
\`/map\`: every public flight on one map, refreshed every 10 seconds, with every airport MyPreflight holds.

- **Map.** Each aircraft is a glyph turned to its track; aircraft on the ground show from zoom 11. Airports cluster
  until zoom 7, and a cluster opens on click. Globe or Mercator, remembered per browser.
- **Panel.** What the panel shows follows how many flights are in view: each flight by phase, with its fin, route
  and a figure, at 60 or fewer; above 80 a summary by phase, the busiest airports and the airlines in view. Between
  the two it keeps what it showed, so a pan doesn't flip it back and forth, and a refresh only ever moves it to the
  summary. In the list, each flight in view is labelled on the map.
- **Selecting.** A flight from the list, a label or the map is pinned at the top of the panel with its figures, and
  stays pinned while the list or summary changes under it. The map pans to it only when it is off-screen. The feed
  carries only what a row draws, so picking a flight loads its aircraft and airline from the flight, and draws the
  track it has flown so far, read again every 10 seconds while it stays live.
- **Airports.** Zoomed in, each airport in view shows its outline. A click shows the airport above its point: local
  time, how many live flights leave or come in, those flights when there are four or fewer, and otherwise a link that
  lists them in the panel. On request the airport is drawn as MyPreflight Map, the same drawing as everywhere else in
  the app, on the globe and on Mercator alike, and the map frames it under the card. Aircraft stay above it.
- **Search.** Flight number, airline, registration or airport; a flight ID opens a flight shared by link.
- **Nobody in the air.** The panel lists the latest arrivals, the 8 public flights that came on block last, each
  opening the flight's page.

When the positions stop coming, the panel keeps the last ones and says when they stopped.`,
      },
    },
  },
} satisfies Meta<typeof LiveMap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const List: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The seeded flights: few enough for the list, grouped by phase. Selecting AA4912 pins it at the top with its aircraft, loaded from the flight, and draws the track it has flown; closing it unpins it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByRole("heading", { name: /In the air/ })).toBeVisible(), { timeout: 15000 });
    await userEvent.click(canvas.getAllByRole("button", { name: /AA4912/ })[0]);
    const pinned = await canvas.findByRole("region", { name: "Selected flight AA4912" });
    await expect(within(pinned).getByRole("link", { name: "Track flight" })).toHaveAttribute(
      "href",
      `/map/${LIVE_FLIGHTS[2].id}`,
    );
    await expect(within(pinned).getByText("Boston to Philadelphia")).toBeVisible();
    await expect(within(pinned).getByText("B77W · N724AN")).toBeVisible();
    await userEvent.click(within(pinned).getByRole("button", { name: "Close flight" }));
    await waitFor(() => expect(canvas.queryByRole("region", { name: "Selected flight AA4912" })).toBeNull());
  },
};

export const Summary: Story = {
  args: { flights: busyLiveFlights(900) },
  parameters: {
    docs: {
      description: {
        story:
          "Nine hundred flights in view: the panel sums them up by phase, with the busiest airports and the airlines in view. Opening a phase lists its flights in view.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inTheAir = await canvas.findByRole("button", { name: /^In the air/ }, { timeout: 15000 });
    await expect(canvas.getByRole("heading", { name: "Busiest airports in view" })).toBeVisible();
    await userEvent.click(inTheAir);
    await expect(inTheAir).toHaveAttribute("aria-expanded", "true");
    await waitFor(() => expect(canvas.getAllByRole("button", { pressed: false }).length).toBeGreaterThan(10));
  },
};

export const AirportFromSearch: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "An airport opened from the panel shows its card above its point and takes the focus; Escape closes it and gives the focus back to the result.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByRole("heading", { name: /In the air/ })).toBeVisible(), { timeout: 15000 });
    await userEvent.type(canvas.getByLabelText("Search live flights and airports"), "PHL");
    const result = await canvas.findByRole("button", { name: /KPHL/ });
    await userEvent.click(result);
    const card = await canvas.findByRole("region", { name: "Philadelphia Intl airport" });
    await waitFor(() => expect(card).toHaveFocus());
    await expect(within(card).getByRole("button", { name: /AA4912 from BOS/ })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvas.queryByRole("region", { name: "Philadelphia Intl airport" })).toBeNull());
    await expect(result).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Clear search" }));
    await expect(canvas.getByLabelText("Search live flights and airports")).toHaveValue("");
  },
};

export const AirportLayoutOnTheMap: Story = {
  args: { flights: [...LIVE_FLIGHTS, WARSAW_TAXIING_FLIGHT] },
  parameters: {
    docs: {
      description: {
        story:
          "Showing an airport's runways, gates and stands draws it as MyPreflight Map, with the flight taxiing there on top, and frames it under its card. It stays drawn when the card closes, and a click on it brings the card back, until it is hidden.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByRole("heading", { name: /In the air/ })).toBeVisible(), { timeout: 15000 });
    await userEvent.type(canvas.getByLabelText("Search live flights and airports"), "WAW");
    await userEvent.click(await canvas.findByRole("button", { name: /EPWA/ }));
    const card = await canvas.findByRole("region", { name: "Warsaw Chopin airport" });
    await userEvent.click(within(card).getByRole("button", { name: "Show runways, gates and stands" }));
    await expect(await within(card).findByRole("status")).toHaveTextContent(
      "2 runways · 7 terminals · 45 gates · 132 stands",
    );
    await waitFor(() => expect(canvasElement.querySelector(".live-airport-chart .chart-pavement")).not.toBeNull(), {
      timeout: 15000,
    });
    await expect(canvasElement.querySelectorAll(".live-airport-chart .live-aircraft")).toHaveLength(1);
    await userEvent.click(within(card).getByRole("button", { name: "Hide" }));
    await waitFor(() => expect(canvasElement.querySelector(".live-airport-chart .leaflet-container")).toBeNull());
    await expect(within(card).getByRole("button", { name: "Show runways, gates and stands" })).toBeVisible();
  },
};

export const PositionsStopped: Story = {
  args: { state: LiveFeedState.Unavailable },
  parameters: {
    docs: {
      description: {
        story:
          "The receiver stopped answering after the last refresh: the last positions stay, with the time they stopped.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("status")).toHaveTextContent(/Positions stopped updating at \d\d:\d\d/);
  },
};

export const Loading: Story = {
  args: { flights: null, state: LiveFeedState.Loading },
};

export const Unavailable: Story = {
  args: { flights: null, state: LiveFeedState.Unavailable },
  parameters: {
    docs: {
      description: {
        story: "The first request failed: the panel says so instead of showing an empty map as if nobody were flying.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Live positions aren’t available right now.");
    await expect(canvas.queryByText(/live ·/)).toBeNull();
  },
};

export const NoFlights: Story = {
  args: { flights: [] },
  parameters: {
    docs: {
      description: {
        story: "Nobody is on a public flight: the panel says so and lists the flights that came on block last.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/Nobody is on a public flight right now/)).toBeVisible();
    const list = canvas.getByRole("region", { name: "Latest arrivals" });
    await expect(within(list).getAllByRole("link")).toHaveLength(8);
    await expect(within(list).getByRole("link", { name: /AA4914/ })).toHaveAttribute(
      "href",
      "/map/17d2f703-957d-4ad1-a620-3c187a70c26a",
    );
  },
};

export const NoFlightsNoArrivals: Story = {
  args: { flights: [], recentFlights: [] },
  parameters: {
    docs: {
      description: {
        story: "With no arrival to list, or while they can't be read, the panel shows its message alone.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/Nobody is on a public flight right now/)).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Latest arrivals" })).toBeNull();
  },
};

export const SearchByFlightId: Story = {
  args: { flights: [] },
  parameters: {
    docs: {
      description: {
        story: "A flight ID that isn't on the live map opens the flight it names, for a flight shared by link.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByLabelText("Search live flights and airports"),
      "6f1c3a52-0b7e-4d2a-9c8e-3f6a1b2c4d5e",
    );
    await expect(await canvas.findByRole("link", { name: "Open flight" })).toHaveAttribute(
      "href",
      "/map/6f1c3a52-0b7e-4d2a-9c8e-3f6a1b2c4d5e",
    );
  },
};
