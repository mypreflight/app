import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { FlightServiceType, FlightStatus } from "~/features/flight/model/flight.model";
import { LiveFlightRow } from "~/features/live-map/components/Panel/LiveFlightRow";
import { busyLiveFlights, LIVE_FLIGHTS } from "../fixtures/liveMap";
import { atWidth } from "../support/frames";

const [checkedIn, , inTheAir, taxiingIn] = LIVE_FLIGHTS;
const [unmarked] = busyLiveFlights(10).filter((flight) => flight.operator.icaoCode === "XMP");

const meta = {
  title: "Live map/Flight row",
  component: LiveFlightRow,
  decorators: [atWidth(328)],
  args: { flight: inTheAir, selected: false, onSelect: fn() },
  argTypes: { flight: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "One flight in the live map's list: the airline's mark, flight number, airline, route and the figure for its phase. Selecting it pins the flight at the top of the panel.",
      },
    },
  },
} satisfies Meta<typeof LiveFlightRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InTheAir: Story = {
  parameters: { docs: { description: { story: "A flight in the air: its flight level and ground speed." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByRole("button", { name: /AA4912/ });
    await expect(row).toHaveAttribute("aria-pressed", "false");
    await expect(within(row).getByText("BOS → PHL")).toBeVisible();
    await expect(within(row).getByText("FL330 · 347 kt")).toBeVisible();
    await userEvent.click(row);
    await expect(args.onSelect).toHaveBeenCalledWith(inTheAir.id);
  },
};

export const AtTheGate: Story = {
  args: { flight: checkedIn },
  parameters: { docs: { description: { story: "A flight at the gate shows its status instead of figures." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Checked in")).toBeVisible();
  },
};

export const CargoLoading: Story = {
  args: {
    flight: { ...checkedIn, status: FlightStatus.BoardingStarted, serviceType: FlightServiceType.Cargo },
  },
  parameters: { docs: { description: { story: "A cargo flight at the gate is loading, not boarding." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Loading")).toBeVisible();
    await expect(canvas.queryByText("Boarding")).toBeNull();
  },
};

export const TaxiingIn: Story = {
  args: { flight: taxiingIn },
  parameters: { docs: { description: { story: "A flight on the ground on the move: the airport and its speed." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("PHL · 14 kt")).toBeVisible();
  },
};

export const Selected: Story = {
  args: { selected: true },
  parameters: { docs: { description: { story: "The flight pinned at the top of the panel." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: /AA4912/ })).toHaveAttribute("aria-pressed", "true");
  },
};

export const WithoutAFin: Story = {
  args: { flight: unmarked },
  parameters: {
    docs: { description: { story: "An airline with neither a tail fin nor a logo: its IATA code stands in." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByRole("button", { name: new RegExp(unmarked.flightNumber) });
    await expect(within(row).getByText("XP")).toBeVisible();
  },
};
