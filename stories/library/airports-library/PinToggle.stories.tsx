import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { PinToggle } from "~/features/airport/components/Library/PinToggle";

const meta = {
  title: "Library/Airports library/Pin toggle",
  component: PinToggle,
  args: {
    code: "JFK",
    pinned: false,
    onToggle: fn(),
  },
  argTypes: {
    code: { description: "The airport's IATA code, which names the button." },
    pinned: { description: "Whether the airport is pinned." },
    onToggle: { description: "Called when the button is pressed." },
  },
  parameters: {
    docs: {
      description: {
        component: `
Pins an airport to the library, the side menu and the flight page's bottom bar, or unpins it. On a row or tile it shows while the pointer is over it
or it has focus, and always once pinned; on a touch screen it always shows and grows to 44 px.
`,
      },
    },
  },
} satisfies Meta<typeof PinToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Unpinned: Story = {
  parameters: { docs: { description: { story: "An airport not pinned yet." } } },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button", { name: "Pin JFK" });
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(button);
    await expect(args.onToggle).toHaveBeenCalledOnce();
  },
};

export const Pinned: Story = {
  args: { pinned: true },
  parameters: { docs: { description: { story: "A pinned airport: the pin is filled and always shown." } } },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button", { name: "Unpin JFK" });
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(button);
    await expect(args.onToggle).toHaveBeenCalledOnce();
  },
};
