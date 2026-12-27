import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ReadyBar } from "~/features/flight/components/Dashboard/Tracking/ReadyBar";
import { TrackingView } from "~/features/flight/model/trackingView.model";

const meta = {
  title: "Current flight/Tracking/Ready bar",
  component: ReadyBar,
  decorators: [
    (Story) => (
      <div className="h-16">
        <Story />
      </div>
    ),
  ],
  args: { view: TrackingView.Approach, onOpen: fn(), onStay: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "When the flight moves on while the pilot is touching the screen, the page doesn't change under their hand. This bar offers the next view instead.",
      },
    },
  },
} satisfies Meta<typeof ReadyBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ApproachIsReady: Story = {
  play: async ({ canvasElement, args }) => {
    const bar = within(within(canvasElement).getByRole("status"));
    await waitFor(() => expect(bar.getByText("Approach is ready")).toBeVisible());
    await userEvent.click(bar.getByRole("button", { name: "Stay here" }));
    await expect(args.onStay).toHaveBeenCalledOnce();
    await userEvent.click(bar.getByRole("button", { name: "Open" }));
    await expect(args.onOpen).toHaveBeenCalledOnce();
  },
};
