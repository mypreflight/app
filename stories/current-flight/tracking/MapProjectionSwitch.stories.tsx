import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { MapProjectionSwitch } from "~/features/flight/components/Map/Element/MapProjectionSwitch";
import type { MapProjection } from "~/features/flight/hooks/useMapProjection";

type SwitchArgs = {
  globeFirst: boolean;
  onChange: (projection: MapProjection) => void;
};

function ProjectionSwitch({ globeFirst, onChange }: SwitchArgs) {
  const [projection, setProjection] = useState<MapProjection>("globe");

  const change = (next: MapProjection) => {
    setProjection(next);
    onChange(next);
  };

  return <MapProjectionSwitch value={projection} onChange={change} globeFirst={globeFirst} />;
}

const meta = {
  title: "Current flight/Tracking/Projection switch",
  component: ProjectionSwitch,
  args: { globeFirst: false, onChange: fn() },
  argTypes: { onChange: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "Switches a map between Mercator and the globe, which is the default. Map options on the Tracking map lists Mercator first; the live map at `/map` puts it in its corner as Globe | Mercator.",
      },
    },
  },
} satisfies Meta<typeof ProjectionSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MercatorFirst: Story = {
  parameters: {
    docs: { description: { story: "The order in Map options on the Tracking map and the other flight maps." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.getAllByRole("button");
    await expect(buttons.map((button) => button.textContent)).toEqual(["Mercator", "Globe"]);
    await expect(canvas.getByRole("button", { name: "Map projection: Globe" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(canvas.getByRole("button", { name: "Map projection: Mercator" }));
    await expect(args.onChange).toHaveBeenCalledWith("mercator");
    await expect(canvas.getByRole("button", { name: "Map projection: Mercator" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
};

export const GlobeFirst: Story = {
  args: { globeFirst: true },
  parameters: {
    docs: { description: { story: "The order on the live map at `/map`: Globe | Mercator." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.getAllByRole("button");
    await expect(buttons.map((button) => button.textContent)).toEqual(["Globe", "Mercator"]);
    await userEvent.click(canvas.getByRole("button", { name: "Map projection: Mercator" }));
    await expect(args.onChange).toHaveBeenCalledWith("mercator");
    await userEvent.click(canvas.getByRole("button", { name: "Map projection: Globe" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("globe");
  },
};
