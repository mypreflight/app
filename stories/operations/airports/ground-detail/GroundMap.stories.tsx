import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { GroundDetailMap } from "~/features/ground-detail/components/GroundDetailMap";
import { warsaw, warsawItem, warsawItems } from "../../../fixtures/groundDetail";

const windsock = warsawItem("node/6213410524");
const windsocks = warsawItems.filter(({ section }) => section === "windsocks");

const meta = {
  title: "Operations/Airports/Ground detail/Ground map",
  component: GroundDetailMap,
  decorators: [
    (Story) => (
      <div className="h-[28rem] w-[40rem]">
        <Story />
      </div>
    ),
  ],
  args: {
    airport: warsaw,
    runways: [],
    terminals: [],
    items: warsawItems,
    shown: windsocks,
    title: "Windsocks",
    selected: null,
    lines: [],
    focus: windsock,
    isLocked: false,
    onPick: fn(),
    onMove: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "The airport's ground, with the kind of element being worked on drawn over the rest. A click picks the nearest element of that kind.",
      },
    },
  },
} satisfies Meta<typeof GroundDetailMap>;

export default meta;

type Story = StoryObj<typeof meta>;

async function clickMiddle(canvasElement: HTMLElement) {
  const pane = canvasElement.querySelector<HTMLElement>(".leaflet-map-pane") as HTMLElement;
  await waitFor(() => expect(pane).not.toHaveClass("leaflet-zoom-anim"));
  const dot = canvasElement.querySelector<SVGPathElement>(".ground-point--active") as SVGPathElement;
  const { left, top } = dot.getBoundingClientRect();
  const map = canvasElement.querySelector<HTMLElement>(".leaflet-container") as HTMLElement;
  await userEvent.pointer({ target: map, keys: "[MouseLeft]", coords: { clientX: left, clientY: top } });
}

export const Picking: Story = {
  parameters: { docs: { description: { story: "Nothing is picked yet: a click by a windsock picks it." } } },
  play: async ({ canvasElement, args }) => {
    await waitFor(async () => {
      await clickMiddle(canvasElement);
      await expect(args.onPick).toHaveBeenCalledWith(windsock.key);
    });
  },
};

export const Picked: Story = {
  args: { selected: windsock, lines: windsock.lines },
  parameters: { docs: { description: { story: "The element picked, its handle, and where OpenStreetMap has it." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Move Windsock" })).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll(".ground-point--origin")).toHaveLength(1);
    await expect(canvasElement.querySelectorAll(".ground-point--selected")).toHaveLength(1);
  },
};
