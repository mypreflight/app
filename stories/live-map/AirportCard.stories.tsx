import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AirportCard } from "~/features/live-map/components/AirportCard";
import { airportTraffic } from "~/features/live-map/model/calculation/liveTraffic.calculation";
import type { AirportMarker } from "~/features/live-map/model/liveMap.model";
import { busyLiveFlights, LIVE_AIRPORTS, LIVE_FLIGHTS } from "../fixtures/liveMap";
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
    onClose: fn(),
    onSelectFlight: fn(),
    onListFlights: fn(),
  },
  argTypes: { traffic: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "An airport clicked on the live map: where it is, its local time and its live flights. Four or fewer are listed; more are listed in the panel.",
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
        story: "An airport nobody is flying from or to right now: the counts read 0 and the card says so.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Nobody is flying from or to here right now.")).toBeVisible();
  },
};
