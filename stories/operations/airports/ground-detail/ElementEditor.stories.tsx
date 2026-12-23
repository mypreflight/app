import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { GroundElementEditor } from "~/features/ground-detail/components/GroundElementEditor";
import { shiftLines } from "~/features/ground-detail/model/calculation/groundGeometry.calculation";
import type { GroundItem } from "~/features/ground-detail/model/groundItem.model";
import { warsawItem } from "../../../fixtures/groundDetail";
import { atWidth } from "../../../support/frames";

const taxiway = warsawItem("way/4887042");
const windsock = warsawItem("node/6213410524");

const movedNorth = (item: GroundItem) => shiftLines(item.lines, [0, 0], [0.0002, 0]);

const stillAt = (item: GroundItem) => ({
  lines: item.lines,
  isMoved: false,
  isSaving: false,
  select: fn(),
  move: fn(),
  putBack: fn(),
  cancel: fn(),
  save: fn(),
  forget: fn(),
});

const meta = {
  title: "Operations/Airports/Ground detail/Element editor",
  component: GroundElementEditor,
  decorators: [atWidth(440)],
  args: { item: taxiway, move: stillAt(taxiway) },
  parameters: {
    docs: {
      description: {
        component:
          "The element picked for moving: how far it is from where OpenStreetMap has it, who moved it last, and the buttons that save the new position or put it back.",
      },
    },
  },
} satisfies Meta<typeof GroundElementEditor>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Picked: Story = {
  parameters: { docs: { description: { story: "Picked and not moved yet." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("As OpenStreetMap has it")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save position" })).toBeDisabled();
    await expect(canvas.queryByRole("button", { name: "Cancel" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "way/4887042" })).toHaveAttribute(
      "href",
      "https://www.openstreetmap.org/way/4887042",
    );
  },
};

export const Moved: Story = {
  args: { move: { ...stillAt(taxiway), lines: movedNorth(taxiway), isMoved: true } },
  parameters: { docs: { description: { story: "Dragged and not saved yet." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("22.2 m north of OpenStreetMap's")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save position" }));
    await expect(args.move.save).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(args.move.cancel).toHaveBeenCalledOnce();
  },
};

export const Corrected: Story = {
  args: { item: windsock, move: stillAt(windsock) },
  parameters: { docs: { description: { story: "Moved and saved earlier." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText(/Alice Doe/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Put back" }));
    await expect(args.move.putBack).toHaveBeenCalledOnce();
  },
};

export const RedrawnSince: Story = {
  args: { item: warsawItem("node/31723891"), move: stillAt(warsawItem("node/31723891")) },
  parameters: { docs: { description: { story: "OpenStreetMap changed the element after it was moved by hand." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText(/has redrawn this element since it was moved/)).toBeVisible();
  },
};

export const NoLongerMapped: Story = {
  args: { item: warsawItem("node/6213410500"), move: stillAt(warsawItem("node/6213410500")) },
  parameters: {
    docs: {
      description: {
        story:
          "OpenStreetMap dropped the element after it was moved by hand, so all that is left is to remove the correction.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText(/no longer holds this element/)).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Save position" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Remove correction" }));
    await expect(args.move.forget).toHaveBeenCalledOnce();
  },
};
