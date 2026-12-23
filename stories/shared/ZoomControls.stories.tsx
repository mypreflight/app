import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { ZoomControls } from "~/shared/ui/Button/ZoomControls";

const meta = {
  title: "Shared/Zoom controls",
  component: ZoomControls,
  args: {
    label: "Profile zoom",
    wholeLabel: "Show the whole flight",
    isZoomed: true,
    canZoomIn: true,
    onZoomOut: fn(),
    onZoomIn: fn(),
    onReset: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Zoom out, zoom in and show everything, for a chart with one axis to zoom. The vertical profile and the debrief charts share it.",
      },
    },
  },
} satisfies Meta<typeof ZoomControls>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Zoomed: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Zoom out" }));
    await userEvent.click(canvas.getByRole("button", { name: "Zoom in" }));
    await userEvent.click(canvas.getByRole("button", { name: "Show the whole flight" }));
    await expect(args.onZoomOut).toHaveBeenCalledOnce();
    await expect(args.onZoomIn).toHaveBeenCalledOnce();
    await expect(args.onReset).toHaveBeenCalledOnce();
  },
};

export const Whole: Story = {
  args: { isZoomed: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Zoom out" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Show the whole flight" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Zoom in" })).toBeEnabled();
  },
};
