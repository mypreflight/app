import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { LivePanelHeading } from "~/features/live-map/components/Panel/LivePanelHeading";
import { atWidth } from "../support/frames";

const meta = {
  title: "Live map/Phase heading",
  component: LivePanelHeading,
  decorators: [atWidth(328)],
  args: { children: "In the air", count: 1234 },
  parameters: {
    docs: {
      description: {
        component:
          "The heading over each group in the live map's panel: a phase in the list with how many flights are in it, or a section of the summary.",
      },
    },
  },
} satisfies Meta<typeof LivePanelHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithCount: Story = {
  parameters: {
    docs: { description: { story: "A phase in the list or the search results, with its flights counted." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = canvas.getByRole("heading", { name: /In the air/ });
    await expect(heading).toBeVisible();
    await expect(within(heading).getByText("1,234")).toBeVisible();
  },
};

export const WithoutCount: Story = {
  args: { children: "Busiest airports in view", count: undefined },
  parameters: { docs: { description: { story: "A section of the summary, which counts on each row instead." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Busiest airports in view" })).toBeVisible();
  },
};
