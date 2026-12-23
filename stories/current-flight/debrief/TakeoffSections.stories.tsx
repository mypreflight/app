import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { TakeoffSections } from "~/features/debrief/components/Section/TakeoffSections";
import { takeoffDebrief } from "../../fixtures/debrief";

const meta = {
  title: "Current flight/Debrief/Takeoff cards",
  component: TakeoffSections,
  args: { takeoff: takeoffDebrief, airport: "FRA", at: takeoffDebrief.key.at, onPick: fn() },
  parameters: {
    layout: "padded",
    docs: {
      description: { component: "The takeoff in the order it was flown: the runway, the rotation and the climb." },
    },
  },
} satisfies Meta<typeof TakeoffSections>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Takeoff: Story = {
  play: async ({ canvasElement }) => {
    const titles = within(canvasElement)
      .getAllByRole("heading")
      .map((heading) => heading.textContent);
    await expect(titles).toEqual(["On the runway", "Rotation", "Climb"]);
  },
};

export const ClimbNotRecorded: Story = {
  args: { takeoff: { ...takeoffDebrief, climb: null } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByText("Climb gradient")).toBeNull();
  },
};
