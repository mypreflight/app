import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { DebriefPartSwitch } from "~/features/debrief/components/DebriefPartSwitch";
import { DebriefPart } from "~/features/debrief/model/debrief.model";

const takeoff = { part: DebriefPart.Takeoff, isRecorded: true, absence: "not recorded" };
const landing = { part: DebriefPart.Landing, isRecorded: true, absence: "not recorded" };

const meta = {
  title: "Current flight/Debrief/Part switch",
  component: DebriefPartSwitch,
  args: { options: [takeoff, landing], active: DebriefPart.Landing, onChange: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "Chooses which half of the flight the debrief shows, at the right of the first card's header. A part that wasn't recorded can't be chosen, and the line beside the switch says why.",
      },
    },
  },
} satisfies Meta<typeof DebriefPartSwitch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BothRecorded: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /^Takeoff/ }));
    await expect(args.onChange).toHaveBeenCalledWith(DebriefPart.Takeoff);
  },
};

export const LandingNotFlownYet: Story = {
  args: {
    options: [takeoff, { ...landing, isRecorded: false, absence: "not flown yet" }],
    active: DebriefPart.Takeoff,
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", { name: /^Landing/ });
    await expect(button).toBeDisabled();
    await expect(within(canvasElement).getByText("Landing not flown yet")).toBeVisible();
  },
};
