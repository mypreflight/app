import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, userEvent, within } from "storybook/test";
import { CompactMapAttribution } from "~/shared/ui/Map/CompactMapAttribution";

async function openCredits(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole("button", { name: "Map credits" }));

  return canvas;
}

const meta = {
  title: "Home/Current location/Map credits",
  component: CompactMapAttribution,
  render: () => (
    <div className="relative h-40 w-[366px] rounded-2xl border border-indigo-300/60 bg-indigo-50">
      <CompactMapAttribution className="right-4 top-4" />
      <p className="absolute bottom-3 left-4 text-sm text-gray-700">Elsewhere on the card</p>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component: `
The map credits of a globe too small to carry the credit line, the phone orb of the dashboard heroes. A © on the
globe's rim opens the line, with its links, under it; pressing © again, Escape or a press anywhere else closes it.
`,
      },
    },
  },
} satisfies Meta<typeof CompactMapAttribution>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Folded: Story = {
  parameters: { docs: { description: { story: "At rest only the © shows." } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Map credits" })).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByRole("link", { name: "OpenStreetMap" })).toBeNull();
  },
};

export const Opened: Story = {
  parameters: { docs: { description: { story: "Pressing © opens the credit line with its links." } } },
  play: async ({ canvasElement }) => {
    const canvas = await openCredits(canvasElement);

    await expect(canvas.getByRole("button", { name: "Map credits" })).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("link", { name: "OpenStreetMap" })).toHaveAttribute(
      "href",
      "https://www.openstreetmap.org/copyright",
    );
    await expect(canvas.getByRole("link", { name: "VersaTiles" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "ESA WorldCover" })).toBeVisible();
  },
};

export const ClosedByEscape: Story = {
  parameters: { docs: { description: { story: "Escape closes the credit line." } } },
  play: async ({ canvasElement }) => {
    const canvas = await openCredits(canvasElement);
    await userEvent.keyboard("{Escape}");

    await expect(canvas.queryByRole("link", { name: "OpenStreetMap" })).toBeNull();
    await expect(canvas.getByRole("button", { name: "Map credits" })).toHaveAttribute("aria-expanded", "false");
  },
};

export const ClosedByPressingElsewhere: Story = {
  parameters: { docs: { description: { story: "A press anywhere outside the credits closes them." } } },
  play: async ({ canvasElement }) => {
    const canvas = await openCredits(canvasElement);
    await userEvent.click(canvas.getByText("Elsewhere on the card"));

    await expect(canvas.queryByRole("link", { name: "OpenStreetMap" })).toBeNull();
  },
};
