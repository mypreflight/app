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
      description: { component: "The landing in the order it was flown: the approach, the flare and the runway." },
    },
  },
} satisfies Meta<typeof LandingSections>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Landing: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const titles = canvas.getAllByRole("heading").map((heading) => heading.textContent);
    await expect(titles).toEqual(["Approach", "Flare", "On the runway"]);
    await userEvent.click(canvas.getByRole("button", { name: "30 ft" }));
    await expect(args.onPick).toHaveBeenCalled();
  },
};

export const NoExitRecorded: Story = {
  args: { landing: { ...landingDebrief, exit: null } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("No exit recorded")).toBeVisible();
  },
};
