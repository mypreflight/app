import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { LiveSearchResults } from "~/features/live-map/components/Panel/LiveSearchResults";
import { searchLive } from "~/features/live-map/model/calculation/liveSearch.calculation";
import { LIVE_AIRPORTS, LIVE_FLIGHTS } from "../fixtures/liveMap";
import { atWidth } from "../support/frames";

const [, , inTheAir] = LIVE_FLIGHTS;
const UNKNOWN_FLIGHT_ID = "7c1e0a52-0b7e-4d2a-9c8e-3f6a1b2c4d5e";

const meta = {
  title: "Live map/Search results",
  component: LiveSearchResults,
  decorators: [atWidth(328)],
  args: {
    query: "PHL",
    results: searchLive("PHL", LIVE_FLIGHTS, LIVE_AIRPORTS),
    selectedId: null,
    onSelectFlight: fn(),
    onSelectAirport: fn(),
  },
  argTypes: { results: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "What the live map's search finds while something is typed: airports by code, name or city, then live flights by phase, matched on flight number, callsign, airline, registration, type or airport. A flight ID opens that flight's page.",
      },
    },
  },
} satisfies Meta<typeof LiveSearchResults>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AirportsAndFlights: Story = {
  parameters: { docs: { description: { story: "An airport code that also matches the flights to it." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: /Airports/ })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /KPHL/ }));
    await expect(args.onSelectAirport).toHaveBeenCalledWith("KPHL");
    await expect(canvas.getByRole("heading", { name: /In the air/ })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /AA4912/ }));
    await expect(args.onSelectFlight).toHaveBeenCalledWith(inTheAir.id);
  },
};

export const LiveFlightById: Story = {
  args: { query: inTheAir.id, results: searchLive(inTheAir.id, LIVE_FLIGHTS, LIVE_AIRPORTS) },
  parameters: { docs: { description: { story: "The ID of a flight on the live map finds that flight alone." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("button")).toHaveLength(1);
    await expect(canvas.getByRole("button", { name: /AA4912/ })).toBeVisible();
  },
};

export const FlightNotOnTheMap: Story = {
  args: { query: UNKNOWN_FLIGHT_ID, results: searchLive(UNKNOWN_FLIGHT_ID, LIVE_FLIGHTS, LIVE_AIRPORTS) },
  parameters: {
    docs: {
      description: {
        story:
          "The ID of a flight that isn't live or isn't public, as in a shared link: it opens on the flight's page.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/That flight isn’t on the live map/)).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Open flight" })).toHaveAttribute(
      "href",
      `/map/${UNKNOWN_FLIGHT_ID}`,
    );
  },
};

export const NoMatch: Story = {
  args: { query: "ZZZZ ", results: searchLive("ZZZZ ", LIVE_FLIGHTS, LIVE_AIRPORTS) },
  parameters: { docs: { description: { story: "Nothing live and no airport answers to what was typed." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No live flight or airport matches “ZZZZ”.")).toBeVisible();
  },
};
