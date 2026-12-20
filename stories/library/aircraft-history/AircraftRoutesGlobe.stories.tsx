import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import { AircraftRoutesGlobe } from "~/features/aircraft/components/History/AircraftRoutesGlobe";
import { divertedAircraft, homeBaseAircraft } from "../../fixtures/aircraftHistory";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Routes flown",
  component: AircraftRoutesGlobe,
  decorators: [atWidth(440)],
  args: { routes: homeBaseAircraft.routes },
  argTypes: {
    routes: { description: "Each route flown with the aircraft once, from departure to where it landed." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The routes the pilot has flown with an aircraft, each as a great circle in Signal Indigo on the globe, with the
airports' codes, framed to fit them all. It sits on the same quiet sky tint as Flight history.
`,
      },
    },
  },
} satisfies Meta<typeof AircraftRoutesGlobe>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SeveralRoutes: Story = {
  parameters: { docs: { description: { story: "Three routes between Boston, Philadelphia and New York." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Routes flown" })).toBeVisible();
    await expect(canvas.getByText("3 routes")).toBeVisible();
    await expect(canvas.getByRole("img", { name: "Globe showing BOS to PHL, JFK to BOS, PHL to JFK" })).toBeVisible();
    await waitFor(() => expect(canvasElement.querySelector("canvas")).not.toBeNull(), { timeout: 8000 });
  },
};

export const OneLongHaul: Story = {
  args: { routes: divertedAircraft.routes },
  parameters: {
    docs: { description: { story: "One transatlantic route, drawn to the airport the flight diverted to." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("1 route")).toBeVisible();
    await expect(canvas.getByRole("img", { name: "Globe showing FRA to PHL" })).toBeVisible();
  },
};
