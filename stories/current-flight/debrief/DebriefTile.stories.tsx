import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { DebriefTile } from "~/features/debrief/components/Section/DebriefTile";

const meta = {
  title: "Current flight/Debrief/Tile",
  component: DebriefTile,
  args: { title: "Approach profile", scale: "NM to the threshold", children: "The chart" },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "One chart's place in a part: its name, what its axis measures, and its zoom buttons.",
      },
    },
  },
} satisfies Meta<typeof DebriefTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithAScale: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Approach profile" })).toBeVisible();
    await expect(canvas.getByText("NM to the threshold")).toBeVisible();
  },
};
