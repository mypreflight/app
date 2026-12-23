import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { GroundReadStatus } from "~/features/ground-detail/components/GroundReadStatus";
import { correctedWarsaw } from "../../../fixtures/groundDetail";
import { atWidth } from "../../../support/frames";

const meta = {
  title: "Operations/Airports/Ground detail/Read status",
  component: GroundReadStatus,
  decorators: [atWidth(440)],
  args: { pulledAt: correctedWarsaw.pulledAt, run: null, isStarting: false, error: null, onRead: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "Above the elements of an airport's ground detail: when they were read from OpenStreetMap, and the button that reads them again. Reading again never touches what was moved by hand.",
      },
    },
  },
} satisfies Meta<typeof GroundReadStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Read: Story = {
  parameters: { docs: { description: { story: "The detail is stored and no read is running." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Read from OpenStreetMap")).toBeVisible();
    await expect(canvas.getByText(/12:32z/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Read again" }));
    await expect(args.onRead).toHaveBeenCalledOnce();
  },
};

export const Reading: Story = {
  args: { run: { startedAt: Date.now() - 42_000, attempt: 1 } },
  parameters: {
    docs: { description: { story: "Operations asked for a fresh read and OpenStreetMap has not answered yet." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Reading OpenStreetMap")).toBeVisible();
    await expect(canvas.getByText("What was moved by hand stays where it was put.")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Read again" })).toBeNull();
  },
};

export const ReadFailed: Story = {
  args: { error: "OpenStreetMap could not be reached in 3 tries. Try again in a few minutes." },
  parameters: {
    docs: { description: { story: "OpenStreetMap could not be reached. What was read before is still there." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("alert")).toHaveTextContent("OpenStreetMap could not be reached in 3 tries.");
    await expect(canvas.getByRole("button", { name: "Read again" })).toBeEnabled();
  },
};
