import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { GroundElementList } from "~/features/ground-detail/components/GroundElementList";
import { warsawItem, warsawItems } from "../../../fixtures/groundDetail";
import { atWidth } from "../../../support/frames";

const taxiways = warsawItems.filter(({ section }) => section === "taxiways");
const corrected = warsawItems.filter(({ correction }) => correction !== null);

const meta = {
  title: "Operations/Airports/Ground detail/Element list",
  component: GroundElementList,
  decorators: [atWidth(440)],
  args: { items: taxiways, selectedKey: null, isLocked: false, onSelect: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "The elements of one kind, or everything moved by hand. Picking one opens it for moving and flies the map to it.",
      },
    },
  },
} satisfies Meta<typeof GroundElementList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Taxiways: Story = {
  parameters: { docs: { description: { story: "One kind of element, in the order of its names." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    const first = canvas.getAllByRole("button")[0];
    await expect(first).toHaveTextContent("Taxiway A8");
    await userEvent.click(first);
    await expect(args.onSelect).toHaveBeenCalledWith(taxiways[0].key);
  },
};

export const MovedByHand: Story = {
  args: { items: corrected, selectedKey: warsawItem("node/6213410524").key },
  parameters: { docs: { description: { story: "What was moved, and what OpenStreetMap says of it since." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("button", { name: /Windsock/ })).toHaveTextContent("Moved");
    await expect(canvas.getByRole("button", { name: /Holding point on C1/ })).toHaveTextContent("Moved, redrawn since");
    await expect(canvas.getByRole("button", { name: /node\/6213410500/ })).toHaveTextContent("No longer mapped");
  },
};

export const Locked: Story = {
  args: { items: corrected, selectedKey: warsawItem("node/6213410524").key, isLocked: true },
  parameters: {
    docs: { description: { story: "An element was moved and not saved yet, so no other can be picked." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("button", { name: /Windsock/ })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: /Holding point on C1/ })).toBeDisabled();
  },
};
