import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { GroundDetailEmptyState } from "~/features/ground-detail/components/GroundDetailEmptyState";
import { atWidth } from "../../../support/frames";

const meta = {
  title: "Operations/Airports/Ground detail/No ground detail",
  component: GroundDetailEmptyState,
  decorators: [atWidth(720)],
  args: { run: null, isStarting: false, error: null, onRead: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "In place of the panel at an airport whose ground was never read from OpenStreetMap, which is every airport that existed before the ground detail did.",
      },
    },
  },
} satisfies Meta<typeof GroundDetailEmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NeverRead: Story = {
  parameters: { docs: { description: { story: "Nothing was read for this airport yet." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("No ground detail yet")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Read OpenStreetMap" }));
    await expect(args.onRead).toHaveBeenCalledOnce();
  },
};

export const Reading: Story = {
  args: { run: { startedAt: Date.now() - 12_000, attempt: 1 } },
  parameters: { docs: { description: { story: "The first read is running." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Reading OpenStreetMap")).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const ReadFailed: Story = {
  args: { error: "OpenStreetMap holds no aerodrome under EPWA." },
  parameters: { docs: { description: { story: "The first read failed." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("alert")).toHaveTextContent("OpenStreetMap holds no aerodrome under EPWA.");
    await expect(canvas.getByRole("button", { name: "Read OpenStreetMap" })).toBeEnabled();
  },
};
