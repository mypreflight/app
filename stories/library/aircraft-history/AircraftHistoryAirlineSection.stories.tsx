import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AircraftHistoryAirlineSection } from "~/features/aircraft/components/History/AircraftHistoryAirlineSection";
import { aircraftHistoryAirlines } from "~/features/aircraft/model/calculation/aircraftHistory.calculation";
import { aircraftHistoryEntries } from "../../fixtures/aircraftHistory";
import { atWidth } from "../../support/frames";

const [american, lufthansa, cargolux] = aircraftHistoryAirlines(aircraftHistoryEntries);

const meta = {
  title: "Library/Aircraft history/Airline",
  component: AircraftHistoryAirlineSection,
  decorators: [atWidth(1096)],
  args: { airline: american },
  argTypes: {
    airline: { description: "One airline's airframes, the latest check-in first, with their flights and block time." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The aircraft flown for one airline: its fin and name, how many airframes and flights and how much block time, and a
card for each airframe in a grid that fits as many as the page has room for.
`,
      },
    },
  },
} satisfies Meta<typeof AircraftHistoryAirlineSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SeveralAirframes: Story = {
  parameters: { docs: { description: { story: "An airline the pilot has flown four airframes for." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const section = canvas.getByRole("region", { name: "American Airlines" });
    await expect(section).toBeVisible();
    await expect(canvas.getByText("4 airframes · 10 flights · 12h 50m")).toBeVisible();
    await expect(
      within(section)
        .getAllByRole("listitem")
        .filter((item) => item.querySelector("article")),
    ).toHaveLength(4);
  },
};

export const OneAirframe: Story = {
  args: { airline: cargolux },
  parameters: {
    docs: {
      description: { story: "An airline the app has no fin for: the heading goes without one." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Cargolux" })).toBeVisible();
    await expect(canvas.getByText("1 airframe · 1 flight · 8h 55m")).toBeVisible();
    await expect(canvas.queryByAltText(/Cargolux/)).toBeNull();
  },
};

export const NothingLandedYet: Story = {
  args: { airline: { ...lufthansa, aircraft: lufthansa.aircraft.slice(0, 1), flights: 1, blockMinutes: 0 } },
  parameters: {
    docs: { description: { story: "Nothing flown for the airline has landed yet, so it has no block time to total." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("1 airframe · 1 flight")).toBeVisible();
  },
};
