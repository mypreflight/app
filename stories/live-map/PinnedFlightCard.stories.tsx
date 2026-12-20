import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { PinnedFlightCard } from "~/features/live-map/components/Panel/PinnedFlightCard";
import {
  busyLiveFlights,
  FAILED_LIVE_FLIGHT_DETAIL,
  GONE_LIVE_FLIGHT_DETAIL,
  LIVE_AIRPORTS,
  LIVE_FLIGHTS,
  LOADING_LIVE_FLIGHT_DETAIL,
  loadedLiveFlightDetail,
} from "../fixtures/liveMap";
import { atWidth, onCard } from "../support/frames";

const [atTheGate, , inTheAir] = LIVE_FLIGHTS;
const boston = LIVE_AIRPORTS.find((airport) => airport.icaoCode === "KBOS");
const philadelphia = LIVE_AIRPORTS.find((airport) => airport.icaoCode === "KPHL");
const [example] = busyLiveFlights(10).filter((flight) => flight.operator.icaoCode === "XMP");
const loaded = loadedLiveFlightDetail();

const meta = {
  title: "Live map/Pinned flight",
  component: PinnedFlightCard,
  decorators: [onCard, atWidth(344)],
  args: {
    flight: inTheAir,
    detail: loaded,
    receivedAt: Date.now(),
    departure: boston,
    destination: philadelphia,
    isLive: true,
    onClose: fn(),
  },
  argTypes: {
    flight: { control: false },
    detail: { control: false },
    departure: { control: false },
    destination: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The selected flight, pinned at the top of the live map's panel: its fin, route and the figures for its phase, with how long ago its position came in. The live feed carries only what a row draws, so the aircraft type, its drawing and the airline's logo come from the flight, loaded when it is picked.",
      },
    },
  },
} satisfies Meta<typeof PinnedFlightCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InTheAir: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("FL330")).toBeVisible();
    await expect(canvas.getByText("B77W · N724AN")).toBeVisible();
    await expect(canvas.getByRole("img", { name: "B77W illustration" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Track flight" })).toHaveAttribute("href", `/map/${inTheAir.id}`);
    await userEvent.click(canvas.getByRole("button", { name: "Close flight" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const AtTheGate: Story = {
  args: { flight: atTheGate },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Checked in")).toBeVisible();
    await expect(canvas.getByText(/On the ground at BOS/)).toBeVisible();
  },
};

export const Loading: Story = {
  args: { detail: LOADING_LIVE_FLIGHT_DETAIL },
  parameters: {
    docs: {
      description: {
        story:
          "Just picked, while the flight loads: the figures come from the live feed at once, the registration stands in for the aircraft, and the drawing's space is held so the list below doesn't jump when it arrives.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("N724AN")).toBeVisible();
    await expect(canvas.getByTestId("aircraft-loading")).toBeInTheDocument();
    await expect(canvas.queryByRole("img", { name: /illustration/ })).toBeNull();
    await expect(canvas.getByText("FL330")).toBeVisible();
  },
};

export const WithoutADrawing: Story = {
  args: { flight: example, detail: loadedLiveFlightDetail("C208"), departure: undefined, destination: undefined },
  parameters: {
    docs: {
      description: {
        story: "An airline without a fin and an aircraft without a drawing: the airline's code stands in for the fin.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByRole("region", { name: `Selected flight ${example.flightNumber}` });
    await expect(within(card).getByText(example.operator.iataCode ?? "")).toBeVisible();
    await expect(within(card).queryByRole("img", { name: /illustration/ })).toBeNull();
    await expect(within(card).getByText(`C208 · ${example.registration}`)).toBeVisible();
    await expect(
      within(card).getByText(`${example.departure.iataCode} to ${example.destination.iataCode}`),
    ).toBeVisible();
  },
};

export const LeftTheMap: Story = {
  args: { isLive: false },
  parameters: {
    docs: {
      description: {
        story:
          "The pinned flight is no longer live, after it came on block or its pilot hid it: the figures give way to a note, and Track flight still opens it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/This flight has left the live map/)).toBeVisible();
  },
};

export const DetailsUnavailable: Story = {
  args: { detail: FAILED_LIVE_FLIGHT_DETAIL },
  parameters: {
    docs: {
      description: {
        story:
          "The flight couldn't be loaded: the live figures stay, the registration stands in for the aircraft, and the card says it tries again every 10 seconds.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/The aircraft and track aren’t available right now/)).toBeVisible();
    await expect(canvas.getByText("N724AN")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Track flight" })).toBeVisible();
  },
};

export const NoLongerShared: Story = {
  args: { detail: GONE_LIVE_FLIGHT_DETAIL },
  parameters: {
    docs: {
      description: {
        story:
          "The flight answered that it isn't there for the public any more, because its pilot hid it after it was picked: Track flight goes, since its page wouldn't open either.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("This flight is no longer shared.")).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "Track flight" })).toBeNull();
  },
};
