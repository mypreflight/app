import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AIRCRAFT_ICON_PX, AircraftIcon } from "~/features/flight/components/Map/Element/AircraftIcon";

const meta = {
  title: "Current flight/Tracking/Aircraft icon",
  component: AircraftIcon,
  parameters: {
    docs: {
      description: {
        component:
          "The flight's own aircraft. Every map draws this one, at one size: Taxi out, In cruise, Oceanic, Taxi in, flight history and the full-screen map, flat or globe.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="flex justify-center rounded-2xl bg-slate-300 p-10 dark:bg-slate-800">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AircraftIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const HeadingNorth: Story = {
  play: async ({ canvasElement }) => {
    const aircraft = within(canvasElement).getByRole("img", { name: "Aircraft" });
    await expect(aircraft).toHaveAttribute("width", String(AIRCRAFT_ICON_PX));
  },
};

export const HeadingWest: Story = {
  args: { bearing: 270 },
  play: async ({ canvasElement }) => {
    const aircraft = within(canvasElement).getByRole("img", { name: "Aircraft" });
    await expect(aircraft.style.transform).toBe("rotate(270deg)");
  },
};
