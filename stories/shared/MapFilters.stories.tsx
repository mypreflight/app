import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { LuDoorOpen, LuPlane, LuTriangleAlert, LuWaypoints } from "react-icons/lu";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { MapZoomControl } from "~/shared/ui/Map/MapControl";
import { MapFilterChoice } from "~/shared/ui/Map/MapFilterChoice";
import { MapFilters } from "~/shared/ui/Map/MapFilters";
import { type MapFilterTile, MapFilterTiles } from "~/shared/ui/Map/MapFilterTiles";
import { closeMapFilters, openedMapFilters } from "../support/mapFilters";

type Layer = "stands" | "gates" | "closures" | "tracks";
type Follow = "aircraft" | "airport";

const TILES: MapFilterTile<Layer>[] = [
  { key: "stands", label: "Stands", icon: LuPlane, count: 277, hint: "close up" },
  { key: "gates", label: "Gates", icon: LuDoorOpen, count: 112 },
  { key: "closures", label: "Closures", icon: LuTriangleAlert, unavailable: "This airport has no NOTAMs" },
];

const FAINT_TILES: MapFilterTile<Layer>[] = [{ key: "tracks", label: "Oceanic tracks", icon: LuWaypoints }];

const FOLLOWS: { value: Follow; label: string }[] = [
  { value: "aircraft", label: "My aircraft" },
  { value: "airport", label: "Whole airport" },
];

type FiltersOnAMapProps = {
  onChange: (key: Layer, isOn: boolean) => void;
};

function FiltersOnAMap({ onChange }: FiltersOnAMapProps) {
  const [on, setOn] = useState<Layer[]>(["stands"]);
  const [dimmed, setDimmed] = useState<Layer[]>([]);
  const [follow, setFollow] = useState<Follow>("aircraft");
  const toggle = (list: Layer[], key: Layer, isIn: boolean) =>
    isIn ? [...list, key] : list.filter((each) => each !== key);
  const isOn = (key: Layer) => on.includes(key);
  const change = (key: Layer, next: boolean) => {
    setOn(toggle(on, key, next));
    onChange(key, next);
  };

  return (
    <div className="relative h-[32rem] rounded-2xl bg-sky-100 dark:bg-slate-800">
      <div className="absolute end-3 bottom-3">
        <MapFilters zoom={<MapZoomControl onZoomIn={fn()} onZoomOut={fn()} />}>
          <MapFilterTiles title="On the map" tiles={TILES} isOn={isOn} onChange={change} />
          <MapFilterTiles
            title="Airspace"
            tiles={FAINT_TILES}
            isOn={isOn}
            onChange={change}
            isDimmed={(key) => dimmed.includes(key)}
            onDim={(key, isDimmed) => setDimmed(toggle(dimmed, key, isDimmed))}
            className="grid-cols-1"
          />
          <MapFilterChoice title="Follow" value={follow} options={FOLLOWS} onChange={setFollow} />
        </MapFilters>
      </div>
    </div>
  );
}

const meta = {
  title: "Shared/Map filters",
  component: FiltersOnAMap,
  args: { onChange: fn() },
  parameters: {
    docs: {
      story: { inline: false, iframeHeight: 560 },
      description: {
        component:
          "What a map draws, chosen the way it is on MyPreflight Maps, whose button, panel and tiles these are. The button stands above the zoom and the panel opens beside it, level with its foot. A tile is a checkbox: it shows how many of a thing the map has, or an icon where nobody counts them, and is tinted while it is on. What Maps doesn't have is a choice between a few ways of working, such as what the map follows, and Dim, for a layer that can be drawn faintly.",
      },
    },
  },
} satisfies Meta<typeof FiltersOnAMap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement, args }) => {
    const panel = await openedMapFilters(canvasElement);
    const stands = panel.getByRole("checkbox", { name: "Stands" });

    await expect(stands).toBeChecked();
    await expect(stands).toHaveAccessibleDescription("close up");
    await expect(panel.getByText("277")).toBeVisible();

    await userEvent.click(panel.getByRole("checkbox", { name: "Gates" }));
    await expect(args.onChange).toHaveBeenCalledWith("gates", true);

    await userEvent.click(panel.getByRole("checkbox", { name: "Oceanic tracks" }));
    await userEvent.click(panel.getByRole("button", { name: "Dim Oceanic tracks" }));
    await expect(panel.getByRole("button", { name: "Dim Oceanic tracks" })).toHaveAttribute("aria-pressed", "true");
    await expect(panel.getByRole("checkbox", { name: "Closures" })).toBeDisabled();

    await userEvent.click(panel.getByRole("button", { name: "Follow: Whole airport" }));
    await expect(panel.getByRole("button", { name: "Follow: Whole airport" })).toHaveAttribute("aria-pressed", "true");
  },
};

export const ClosedAgain: Story = {
  parameters: {
    docs: { description: { story: "Escape closes the panel and hands focus back to its button." } },
  },
  play: async ({ canvasElement }) => {
    await openedMapFilters(canvasElement);
    await closeMapFilters(canvasElement);
    await waitFor(() => expect(within(canvasElement).getByRole("button", { name: "Filters" })).toHaveFocus());
  },
};
