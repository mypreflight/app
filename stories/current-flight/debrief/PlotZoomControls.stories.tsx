import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { PlotZoomControls } from "~/features/debrief/components/Chart/PlotZoomControls";

const meta = {
  title: "Current flight/Debrief/Chart zoom",
  component: PlotZoomControls,
  args: {
    label: "Approach profile zoom",
    wholeLabel: "Show the whole approach",
    zoom: { view: null, least: 0.1, change: fn() },
    focus: 1,
  },
  parameters: {
    docs: {
      description: {
        component:
          "Zooms one chart around the shared moment, or around the middle once that moment is out of view, so zooming in on an approach closes in on the touchdown.",
      },
    },
  },
} satisfies Meta<typeof PlotZoomControls>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Whole: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Zoom out" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Zoom in" }));
    await expect(args.zoom.change).toHaveBeenCalledWith({ start: 0.5, end: 1 });
  },
};

export const AsCloseAsItGoes: Story = {
  args: { zoom: { view: { start: 0.9, end: 1 }, least: 0.1, change: fn() } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Zoom in" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Show the whole approach" }));
    await expect(args.zoom.change).toHaveBeenCalledWith(null);
  },
};
