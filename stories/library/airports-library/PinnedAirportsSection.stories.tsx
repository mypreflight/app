import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { PinnedAirportsSection } from "~/features/airport/components/Library/PinnedAirportsSection";
import { outlinesOf } from "../../fixtures/airports";
import {
  gander,
  kennedy,
  libraryAirports,
  orly,
  philadelphia,
  pinnedSnapshot,
  runwaysOf,
} from "../../fixtures/airportsLibrary";
import { frankfurt } from "../../fixtures/frankfurt";
import { withApi } from "../../support/api";
import { atWidth, CARD_WIDTHS } from "../../support/frames";
import { pinning, storedPins, withPinnedAirports } from "../../support/pins";

const meta = {
  title: "Library/Airports library/Pinned",
  component: PinnedAirportsSection,
  decorators: [
    withPinnedAirports,
    withApi({ airportService: { fetchOutline: outlinesOf(libraryAirports) }, runwayService: { fetchAll: runwaysOf } }),
    atWidth(1100),
  ],
  beforeEach: pinning([kennedy, philadelphia, gander, orly].map(pinnedSnapshot)),
  args: { airports: libraryAirports },
  argTypes: {
    airports: { control: false, description: "Every airport in the library, which gives each pin its local time." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The airports the pilot pinned, each a tile with its drawing, codes, local time, name and place, in the order they
were pinned. Pins are kept in this browser, listed in the side menu's Airports panel and shown on the flight page's
bottom bar. The wall is four tiles wide on a wide
page, three on a laptop and two on a phone. With nothing pinned it says how to pin one.
`,
      },
    },
  },
} satisfies Meta<typeof PinnedAirportsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Wall: Story = {
  parameters: { docs: { description: { story: "Four pinned airports, one of them with nothing to draw." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tiles = canvas.getAllByRole("listitem");
    await expect(tiles).toHaveLength(4);
    await expect(canvas.getByRole("link", { name: `${kennedy.name}, JFK` })).toHaveAttribute(
      "href",
      `/airports-library/${kennedy.id}`,
    );
    await waitFor(() => expect(tiles[0].querySelector(".airport-diagram-asphalt")?.getAttribute("d")).not.toBe(""));
    await waitFor(() => expect(tiles[3].querySelector(".airport-diagram")).toHaveAttribute("data-empty"));
    await userEvent.click(canvas.getByRole("button", { name: "Unpin YQX" }));
    await expect(canvas.getAllByRole("listitem")).toHaveLength(3);
    await expect(storedPins().map(({ iataCode }) => iataCode)).toEqual(["JFK", "PHL", "ORY"]);
  },
};

export const NoLongerInTheLibrary: Story = {
  args: { airports: libraryAirports.filter(({ id }) => id !== frankfurt.id) },
  beforeEach: pinning([pinnedSnapshot(frankfurt)]),
  parameters: {
    docs: {
      description: {
        story: "A pinned airport that has since left the library: its tile stays, without a local time.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const [tile] = within(canvasElement).getAllByRole("listitem");
    await expect(tile).toHaveTextContent("FRA");
    await expect(tile).not.toHaveTextContent("local");
  },
};

export const NothingPinned: Story = {
  beforeEach: pinning([]),
  decorators: [atWidth(CARD_WIDTHS.desktop)],
  parameters: { docs: { description: { story: "Before the pilot pins an airport." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("0")).toBeVisible();
    await expect(
      canvas.getByText("Pin an airport from the list below. It stays here and in the side menu, in this browser."),
    ).toBeVisible();
  },
};
