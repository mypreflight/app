import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { NearestAirportsSection } from "~/features/airport/components/Library/NearestAirportsSection";
import { atNewYork, nearestTo, overTheAtlantic } from "../../fixtures/airportsLibrary";
import { withApi } from "../../support/api";
import { atWidth, CARD_WIDTHS } from "../../support/frames";
import { pinning, storedPins, withPinnedAirports } from "../../support/pins";

const meta = {
  title: "Library/Airports library/Nearest airports",
  component: NearestAirportsSection,
  decorators: [
    withPinnedAirports,
    withApi({ airportService: { fetchNearest: nearestTo } }),
    atWidth(CARD_WIDTHS.desktop),
  ],
  beforeEach: pinning([]),
  args: {
    anchor: atNewYork,
    locating: false,
  },
  argTypes: {
    anchor: {
      control: false,
      description: "Where the list is measured from: the airport the pilot is at, or the aircraft's last position.",
    },
    locating: { description: "Whether the pilot's place is still being worked out." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The ten airports nearest the pilot, nearest first, under a line saying where they were measured from. Between
flights that is the airport the pilot is at. During a flight it is the departure until takeoff and the destination
from taxi-in; in the air it is the aircraft's last reported position, and the list is asked for again once the
aircraft has moved 25 nm. The airport the pilot is at reads Here.
`,
      },
    },
  },
} satisfies Meta<typeof NearestAirportsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnTheGround: Story = {
  parameters: { docs: { description: { story: "Between flights, or at either end of a flight." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("from JFK, where you are")).toBeVisible();
    const rows = await canvas.findAllByRole("listitem");
    await expect(rows).toHaveLength(10);
    await expect(rows[0]).toHaveTextContent("Here");
    await expect(rows[1]).toHaveTextContent("PHL");
    await expect(canvas.getByText("The 10 nearest. Search to find any other airport.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Pin PHL" }));
    await waitFor(() => expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["PHL"]));
    await waitFor(() => expect(canvas.getByRole("button", { name: "Unpin PHL" })).toBeVisible());
  },
};

export const InTheAir: Story = {
  args: { anchor: overTheAtlantic },
  parameters: {
    docs: { description: { story: "In flight: measured from the aircraft, here over the North Atlantic." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("from the aircraft, 51°26′N 047°17′W")).toBeVisible();
    const rows = await canvas.findAllByRole("listitem");
    await expect(rows[0]).toHaveTextContent("YYT");
    await expect(canvas.queryByText("Here")).toBeNull();
  },
};

export const Locating: Story = {
  args: { anchor: null, locating: true },
  parameters: { docs: { description: { story: "While the pilot's place is worked out." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("listitem")).toBeNull();
    await expect(canvasElement.querySelectorAll(".animate-pulse")).toHaveLength(5);
  },
};

export const PlaceUnknown: Story = {
  args: { anchor: null },
  parameters: {
    docs: {
      description: {
        story:
          "When the pilot's place is unknown: no flight and no travel on record, or in the air before the first position.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        "The nearest airports show once we know where you are. Search to find any airport meanwhile.",
      ),
    ).toBeVisible();
  },
};

export const Unavailable: Story = {
  decorators: [withApi({ airportService: {} })],
  parameters: { docs: { description: { story: "When the nearest airports can't be loaded." } } },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText(
        "The nearest airports can’t be loaded right now. Search to find any airport.",
      ),
    ).toBeVisible();
  },
};
