import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { GroundReadStatus } from "~/features/ground-detail/components/GroundReadStatus";
import { correctedWarsaw } from "../../../fixtures/groundDetail";
import { atWidth } from "../../../support/frames";

const meta = {
  title: "Operations/Airports/Ground detail/Read status",
  component: GroundReadStatus,
  decorators: [atWidth(440)],
  args: { pulledAt: correctedWarsaw.pulledAt, run: null, error: null },
  parameters: {
    docs: {
      description: {
        component:
          "Above the elements of an airport's ground detail: when they were read from OpenStreetMap, and the button that opens the importer. Importing again never touches what was moved by hand.",
      },
    },
  },
} satisfies Meta<typeof GroundReadStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Read: Story = {
  parameters: { docs: { description: { story: "The detail is stored and no read is running." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Read from OpenStreetMap")).toBeVisible();
    await expect(canvas.getByText(/12:32z/)).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Enrich data" })).toHaveAttribute(
      "href",
      expect.stringContaining("?enrich"),
    );
  },
};

export const Reading: Story = {
  args: { run: { startedAt: Date.now() - 42_000, attempt: 1 } },
  parameters: {
    docs: { description: { story: "The automatic import of a new airport is reading the ground detail." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Reading OpenStreetMap")).toBeVisible();
    await expect(canvas.getByText("What was moved by hand stays where it was put.")).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "Enrich data" })).toBeNull();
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
    await expect(canvas.getByRole("link", { name: "Enrich data" })).toBeVisible();
  },
};
