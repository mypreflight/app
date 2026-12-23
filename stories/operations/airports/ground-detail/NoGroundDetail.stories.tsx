import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { GroundDetailEmptyState } from "~/features/ground-detail/components/GroundDetailEmptyState";
import { atWidth } from "../../../support/frames";

const meta = {
  title: "Operations/Airports/Ground detail/No ground detail",
  component: GroundDetailEmptyState,
  decorators: [atWidth(720)],
  args: { run: null, error: null },
  parameters: {
    docs: {
      description: {
        component:
          "In place of the panel at an airport whose ground was never imported. Enrich data opens the same importer as the button in the airport's header.",
      },
    },
  },
} satisfies Meta<typeof GroundDetailEmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NeverRead: Story = {
  parameters: { docs: { description: { story: "Nothing was read for this airport yet." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("No ground detail yet")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Enrich data" })).toHaveAttribute(
      "href",
      expect.stringContaining("?enrich"),
    );
  },
};

export const Reading: Story = {
  args: { run: { startedAt: Date.now() - 12_000, attempt: 1 } },
  parameters: {
    docs: {
      description: { story: "The airport was just created, and its automatic import is reading the ground detail." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Reading OpenStreetMap")).toBeVisible();
    await expect(canvas.queryByRole("link")).toBeNull();
  },
};

export const ReadFailed: Story = {
  args: { error: "OpenStreetMap holds no aerodrome under EPWA." },
  parameters: { docs: { description: { story: "The automatic import's read of the ground detail failed." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("alert")).toHaveTextContent("OpenStreetMap holds no aerodrome under EPWA.");
    await expect(canvas.getByRole("link", { name: "Enrich data" })).toBeVisible();
  },
};
