import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { LandingSections } from "~/features/debrief/components/Section/LandingSections";
import { landingDebrief } from "../../fixtures/debrief";

const meta = {
  title: "Current flight/Debrief/Landing cards",
  component: LandingSections,
  args: { landing: landingDebrief, airport: "JFK", at: landingDebrief.key.at, onPick: fn() },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The landing: the path along the runway and the figures at touchdown, then the approach and the flare.",
      },
    },
  },
} satisfies Meta<typeof LandingSections>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Landing: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const titles = canvas.getAllByRole("heading").map((heading) => heading.textContent);
    await expect(titles).toEqual(["Landing", "On the runway", "Sink rate at touchdown", "Approach profile", "Flare"]);
    canvas.getByRole("slider", { name: "Sink rate, pitch and G around touchdown" }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.queryByRole("table")).toBeNull();
    await expect(args.onPick).toHaveBeenCalled();

    const zoom = within(canvas.getByRole("group", { name: "Approach profile zoom" }));
    await expect(zoom.getByRole("button", { name: "Zoom out" })).toBeDisabled();
    await userEvent.click(zoom.getByRole("button", { name: "Zoom in" }));
    await userEvent.click(zoom.getByRole("button", { name: "Show the whole approach" }));
    await expect(zoom.getByRole("button", { name: "Zoom out" })).toBeDisabled();
  },
};

export const NoExitRecorded: Story = {
  args: { landing: { ...landingDebrief, exit: null } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByText(/rollout$/)).toBeNull();
  },
};
