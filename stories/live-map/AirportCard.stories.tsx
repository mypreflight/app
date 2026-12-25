import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { AirportCard } from "~/features/live-map/components/AirportCard";
import { airportTraffic } from "~/features/live-map/model/calculation/liveTraffic.calculation";
import { AirportLayoutState } from "~/features/live-map/model/liveMap.model";
import {
  busyLiveFlights,
  EMPTY_AIRPORT_LAYOUT,
  frankfurtLayout,
  LIVE_AIRPORTS,
  LIVE_FLIGHTS,
} from "../fixtures/liveMap";
import { atWidth } from "../support/frames";

function airport(icaoCode: string): AirportMarker {
  const found = LIVE_AIRPORTS.find((candidate) => candidate.icaoCode === icaoCode);
  if (found === undefined) throw new Error(`No airport ${icaoCode} in the fixture`);
  return found;
}

const meta = {
  title: "Live map/Airport card",
  component: AirportCard,
  decorators: [atWidth(288)],
  args: {
    traffic: airportTraffic(airport("KPHL"), LIVE_FLIGHTS),
    focusOnOpen: false,
    layout: null,
    onClose: fn(),
    onSelectFlight: fn(),
    onListFlights: fn(),
    onShowLayout: fn(),
    onHideLayout: fn(),
  },
  argTypes: { traffic: { control: false }, layout: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "An airport clicked on the live map: where it is, its local time and its live flights, kept compact because it sits over the map. Four or fewer flights are listed; more are listed in the panel. On request the airport is drawn on the map as MyPreflight Map, and the map then frames it under the card.",
      },
    },
  },
} satisfies Meta<typeof AirportCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FewFlights: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "An airport with four or fewer live flights from or to it: each is listed, and choosing one pins it in the panel.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /AA4912 from BOS/ }));
    await expect(args.onSelectFlight).toHaveBeenCalledWith(LIVE_FLIGHTS[2].id);
    await userEvent.click(canvas.getByRole("button", { name: "Close airport" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const OpenedFromThePanel: Story = {
  args: { focusOnOpen: true },
  parameters: {
    docs: {
      description: {
        story:
          "Opened from a search result or a busiest-airports row rather than the map: the card takes the focus, so a keyboard or screen reader lands on it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByRole("region", { name: "Philadelphia Intl airport" });
    await waitFor(() => expect(card).toHaveFocus());
    await userEvent.tab();
    await expect(within(card).getByRole("button", { name: "Close airport" })).toHaveFocus();
  },
};

export const ManyFlights: Story = {
  args: { traffic: airportTraffic(airport("EDDF"), busyLiveFlights(600)) },
  parameters: {
    docs: {
      description: {
        story:
          "A busy airport, with more live flights than the card lists: it gives the counts and hands the full list to the panel.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^List its \d+ flights$/ }));
    await expect(args.onListFlights).toHaveBeenCalledWith("EDDF");
  },
};

export const NoFlights: Story = {
  args: { traffic: airportTraffic(airport("BIKF"), LIVE_FLIGHTS) },
  parameters: {
    docs: {
      description: {
        story: "An airport nobody is flying from or to right now: one line says so, instead of two zeros.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No live flights from or to here right now.")).toBeVisible();
    await expect(canvas.queryByText("0")).toBeNull();
    await expect(canvas.getByText("Local time", { exact: false })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Show runways, gates and stands" }));
    await expect(args.onShowLayout).toHaveBeenCalledOnce();
  },
};

export const LoadingLayout: Story = {
  args: { traffic: airportTraffic(airport("EDDF"), LIVE_FLIGHTS), layout: frankfurtLayout(AirportLayoutState.Loading) },
  parameters: { docs: { description: { story: "While the runways, gates and stands load." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: /Loading runways, gates and stands/ })).toBeDisabled();
  },
};

export const LayoutShown: Story = {
  args: { traffic: airportTraffic(airport("EDDF"), LIVE_FLIGHTS), layout: frankfurtLayout() },
  parameters: {
    docs: { description: { story: "With the layout on the map, the card counts what it drew and can hide it again." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent("4 runways · 2 terminals · 3 gates · 4 stands");
    await userEvent.click(canvas.getByRole("button", { name: "Hide" }));
    await expect(args.onHideLayout).toHaveBeenCalledOnce();
  },
};

export const NothingHeld: Story = {
  args: { traffic: airportTraffic(airport("BIKF"), LIVE_FLIGHTS), layout: EMPTY_AIRPORT_LAYOUT },
  parameters: { docs: { description: { story: "An airport we hold no runways, gates or stands for yet." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent("We hold no runways, gates or stands here yet.");
  },
};

export const LayoutFailed: Story = {
  args: { traffic: airportTraffic(airport("EDDF"), LIVE_FLIGHTS), layout: frankfurtLayout(AirportLayoutState.Failed) },
  parameters: {
    docs: { description: { story: "The layout couldn't be read: the card says so and offers to try again." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("The runways, gates and stands couldn’t be loaded.");
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(args.onShowLayout).toHaveBeenCalledOnce();
  },
};
