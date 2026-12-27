import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AircraftIcon } from "~/features/flight/components/Map/Element/AircraftIcon";
import { AirportDot } from "~/features/flight/components/Map/Element/AirportDot";

const meta = {
  title: "Current flight/Tracking/Airport dot",
  component: AirportDot,
  args: { icaoCode: "EDDF" },
  parameters: {
    docs: {
      description: {
        component:
          "An airport on a route's map: a dot on the airport with its ICAO code under it. Indigo for the flight's airports, blue for the ETOPS ones and red for a diversion.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="flex h-40 items-center justify-center rounded-2xl bg-slate-200 dark:bg-slate-900">
        <div className="relative size-0">
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof AirportDot>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OfTheFlight: Story = {};

export const Etops: Story = { args: { icaoCode: "EINN", tone: "etops", isClickable: true } };

export const EtopsOpen: Story = {
  args: { icaoCode: "EINN", tone: "etops", isClickable: true, isOpen: true },
  parameters: { docs: { description: { story: "Its window is open in the map." } } },
};

export const Diversion: Story = { args: { icaoCode: "CYQX", tone: "diversion" } };

export const WithTheAircraft: Story = {
  args: { icaoCode: "KJFK", hasAircraft: true },
  parameters: { docs: { description: { story: "The code moves down, out from under the aircraft standing there." } } },
  render: (args) => (
    <>
      <AirportDot {...args} />
      <span className="absolute -translate-x-1/2 -translate-y-1/2">
        <AircraftIcon />
      </span>
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const aircraft = canvas.getByRole("img", { name: "Aircraft" }).getBoundingClientRect();
    await expect(canvas.getByText("KJFK").getBoundingClientRect().top).toBeGreaterThan(aircraft.bottom - 6);
  },
};
