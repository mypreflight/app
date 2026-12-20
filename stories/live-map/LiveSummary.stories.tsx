import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { LiveSummary } from "~/features/live-map/components/Panel/LiveSummary";
import { flightsInPhase, phaseCounts } from "~/features/live-map/model/calculation/livePhase.calculation";
import { airlinesOf, busiestAirports } from "~/features/live-map/model/calculation/liveTraffic.calculation";
import { AIRLINES_SHOWN, BUSIEST_AIRPORTS_SHOWN, LivePhase } from "~/features/live-map/model/liveMap.model";
import { busyLiveFlights, LIVE_AIRPORTS } from "../fixtures/liveMap";
import { atWidth } from "../support/frames";

const BUSY = busyLiveFlights(240);
const AIRBORNE = BUSY.filter((flight) => flight.status === FlightStatus.InCruise);
const [busiest] = busiestAirports(LIVE_AIRPORTS, BUSY, BUSIEST_AIRPORTS_SHOWN);

const meta = {
  title: "Live map/Summary",
  component: LiveSummary,
  decorators: [atWidth(328)],
  args: {
    phases: phaseCounts(BUSY),
    openPhase: null,
    openPhaseFlights: [],
    busiest: busiestAirports(LIVE_AIRPORTS, BUSY, BUSIEST_AIRPORTS_SHOWN),
    airlines: airlinesOf(BUSY, AIRLINES_SHOWN),
    selectedId: null,
    onTogglePhase: fn(),
    onSelectFlight: fn(),
    onSelectAirport: fn(),
  },
  argTypes: {
    phases: { control: false },
    openPhaseFlights: { control: false },
    busiest: { control: false },
    airlines: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "What the live map's panel shows when more than 80 flights are in view: how many are in each phase, the busiest airports in view and the airlines flying there. A phase opens into its flights; an airport opens its card on the map.",
      },
    },
  },
} satisfies Meta<typeof LiveSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Busy: Story = {
  parameters: { docs: { description: { story: "240 flights in view, every phase closed." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const inTheAir = canvas.getByRole("button", { name: /^In the air/ });
    await expect(inTheAir).toHaveAttribute("aria-expanded", "false");
    await expect(within(inTheAir).getByText(String(AIRBORNE.length))).toBeVisible();
    await userEvent.click(inTheAir);
    await expect(args.onTogglePhase).toHaveBeenCalledWith(LivePhase.InTheAir);
    await userEvent.click(canvas.getByRole("button", { name: new RegExp(`^${busiest.airport.icaoCode},`) }));
    await expect(args.onSelectAirport).toHaveBeenCalledWith(busiest.airport.icaoCode);
    await expect(canvas.getByRole("listitem", { name: /^American Airlines: \d+ flights$/ })).toBeVisible();
    await expect(canvas.getByText(/The list shows each flight once 60 or fewer are in view/)).toBeVisible();
  },
};

export const PhaseOpen: Story = {
  args: { openPhase: LivePhase.InTheAir, openPhaseFlights: flightsInPhase(BUSY, LivePhase.InTheAir) },
  parameters: { docs: { description: { story: "A phase opened: its flights listed under it, forty at a time." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: /^In the air/ })).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByText(`${AIRBORNE.length - 40} more as you scroll`)).toBeInTheDocument();
    const [first] = flightsInPhase(BUSY, LivePhase.InTheAir);
    await userEvent.click(canvas.getByRole("button", { name: new RegExp(`^${first.flightNumber} `) }));
    await expect(args.onSelectFlight).toHaveBeenCalledWith(first.id);
  },
};

export const OnlyInTheAir: Story = {
  args: {
    phases: phaseCounts(AIRBORNE),
    busiest: busiestAirports(LIVE_AIRPORTS, AIRBORNE, BUSIEST_AIRPORTS_SHOWN),
    airlines: airlinesOf(AIRBORNE, AIRLINES_SHOWN),
  },
  parameters: {
    docs: { description: { story: "A view over the ocean, with nobody on the ground: the empty phases can't open." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: /^At the gate/ })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: /^Taxiing out/ })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: /^In the air/ })).toBeEnabled();
  },
};
