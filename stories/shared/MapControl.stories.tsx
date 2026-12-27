import type { Meta, StoryObj } from "@storybook/react-vite";
import { LuChartSpline, LuMaximize2 } from "react-icons/lu";
import { expect, fn, userEvent, within } from "storybook/test";
import {
  MapControlButton,
  MapControlGroup,
  MapControlReading,
  MapRoundButton,
  MapZoomControl,
} from "~/shared/ui/Map/MapControl";

const meta = {
  title: "Shared/Map controls",
  component: MapZoomControl,
  args: { onZoomIn: fn(), onZoomOut: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "One look for what a pilot presses on any map. The zoom stands in the bottom right corner, round-ended, as on MyPreflight Maps, with any other round button above it. Buttons with a name, such as Vertical profile, stand in a capsule of the same height along the map's edge, and a reading such as the wind has a lower one and can't be pressed.",
      },
    },
  },
} satisfies Meta<typeof MapZoomControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Zoom: Story = {
  play: async ({ canvasElement, args }) => {
    const zoom = within(within(canvasElement).getByRole("group", { name: "Map zoom" }));
    await userEvent.click(zoom.getByRole("button", { name: "Zoom in" }));
    await userEvent.click(zoom.getByRole("button", { name: "Zoom out" }));
    await expect(args.onZoomIn).toHaveBeenCalledOnce();
    await expect(args.onZoomOut).toHaveBeenCalledOnce();
  },
};

export const AlongTheEdge: Story = {
  render: () => (
    <div className="flex items-end gap-3">
      <MapControlGroup label="Vertical profile">
        <MapControlButton icon={<LuChartSpline aria-hidden={true} />}>Vertical profile</MapControlButton>
      </MapControlGroup>
      <MapControlReading>240° 8 kt</MapControlReading>
      <MapRoundButton aria-label="Expand the map">
        <LuMaximize2 aria-hidden={true} />
      </MapRoundButton>
    </div>
  ),
};
