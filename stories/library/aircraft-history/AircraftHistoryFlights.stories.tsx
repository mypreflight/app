import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AircraftHistoryFlights } from "~/features/aircraft/components/History/AircraftHistoryFlights";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import {
  daysAgo,
  divertedAircraft,
  homeBaseAircraft,
  unconfirmedCheckedInAircraft,
  withYouAircraft,
} from "../../fixtures/aircraftHistory";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Your flights",
  component: AircraftHistoryFlights,
  decorators: [atWidth(640)],
  args: { entry: homeBaseAircraft },
  argTypes: {
    entry: { description: "The airframe, with every flight the pilot has flown on it, the latest check-in first." },
  },
  parameters: {
    docs: {
      description: {
        component: `
Every flight the pilot has flown on an aircraft, the latest first: the flight number and route, the cities, the block
time and the day it left the stand. A flight still under way says so instead of a block time; a diverted one names the
airport it landed at. A row opens the flight.
`,
      },
    },
  },
} satisfies Meta<typeof AircraftHistoryFlights>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SeveralFlights: Story = {
  parameters: { docs: { description: { story: "A home-base aircraft flown four times." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Your flights with N724AN" })).toBeVisible();
    await expect(canvas.getByText("4 flights")).toBeVisible();
    const rows = canvas.getAllByRole("link");
    await expect(rows.map((row) => row.querySelector(".font-bold")?.textContent)).toEqual([
      "AA4912",
      "AA101",
      "AA100",
      "AA4905",
    ]);
    await expect(rows[0]).toHaveAttribute("href", "/track/0d6f2e51-7c3b-4b89-a1e4-5f9c2d8b7a10");
    await expect(rows[1]).toHaveTextContent("1h 15m");
    await expect(rows[1]).toHaveTextContent(dateToIcaoDate(daysAgo(12)));
  },
};

export const Diverted: Story = {
  args: { entry: divertedAircraft },
  parameters: { docs: { description: { story: "A flight that landed away from its destination." } } },
  play: async ({ canvasElement }) => {
    const row = within(canvasElement).getByRole("link");
    await expect(row).toHaveTextContent("FRAtoPHL");
    await expect(within(row).getByText("Diverted from JFK")).toBeVisible();
    await expect(row).toHaveTextContent("8h 55m");
  },
};

export const FlyingNow: Story = {
  args: { entry: withYouAircraft },
  parameters: { docs: { description: { story: "The pilot is flying it now." } } },
  play: async ({ canvasElement }) => {
    const row = within(canvasElement).getByRole("link");
    await expect(within(row).getByText("Flying now")).toBeVisible();
    await expect(canvasElement).toHaveTextContent("1 flight");
  },
};

export const CheckedIn: Story = {
  args: { entry: unconfirmedCheckedInAircraft },
  parameters: { docs: { description: { story: "Checked in, not yet off block." } } },
  play: async ({ canvasElement }) => {
    const row = within(canvasElement).getByRole("link");
    await expect(within(row).getByText("Checked in")).toBeVisible();
    await expect(within(row).getByText("Not yet off block")).toBeVisible();
  },
};
