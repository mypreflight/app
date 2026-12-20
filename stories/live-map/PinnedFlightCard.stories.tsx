import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { PinnedFlightCard } from "~/features/live-map/components/Panel/PinnedFlightCard";
import { busyLiveFlights, LIVE_AIRPORTS, LIVE_FLIGHTS } from "../fixtures/liveMap";
import { atWidth, onCard } from "../support/frames";

const [atTheGate, , inTheAir] = LIVE_FLIGHTS;
const boston = LIVE_AIRPORTS.find((airport) => airport.icaoCode === "KBOS");
const philadelphia = LIVE_AIRPORTS.find((airport) => airport.icaoCode === "KPHL");
const [example] = busyLiveFlights(10).filter((flight) => flight.operator.icaoCode === "XMP");
const unillustrated = { ...example, aircraft: { ...example.aircraft, type: "C208" } };

const meta = {
  title: "Live map/Pinned flight",
  component: PinnedFlightCard,
  decorators: [onCard, atWidth(344)],
  args: {
    flight: inTheAir,
    receivedAt: Date.now(),
    departure: boston,
    destination: philadelphia,
    isLive: true,
    onClose: fn(),
  },
  argTypes: {
    flight: { control: false },
    departure: { control: false },
    destination: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The selected flight, pinned at the top of the live map's panel: its fin, route, aircraft drawing and the figures for its phase, with how long ago its position came in.",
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

export const WithoutADrawing: Story = {
  args: { flight: unillustrated, departure: undefined, destination: undefined },
  parameters: {
    docs: {
      description: {
        story: "An airline without a fin and an aircraft without a drawing: the airline's code stands in for the fin.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByRole("region", { name: `Selected flight ${unillustrated.flightNumber}` });
    await expect(within(card).getByText(unillustrated.operator.iataCode ?? "")).toBeVisible();
    await expect(within(card).queryByRole("img", { name: /illustration/ })).toBeNull();
    await expect(
      within(card).getByText(`${unillustrated.departure.iataCode} to ${unillustrated.destination.iataCode}`),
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
