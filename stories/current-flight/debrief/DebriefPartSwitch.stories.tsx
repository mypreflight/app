import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { DebriefPartSwitch } from "~/features/debrief/components/DebriefPartSwitch";
import { DebriefPart } from "~/features/debrief/model/debrief.model";

const takeoff = { part: DebriefPart.Takeoff, airport: "FRA", runway: "07C", isRecorded: true, absence: "Not recorded" };
const landing = { part: DebriefPart.Landing, airport: "JFK", runway: "31L", isRecorded: true, absence: "Not recorded" };

const meta = {
  title: "Current flight/Debrief/Part switch",
  component: DebriefPartSwitch,
  args: { options: [takeoff, landing], active: DebriefPart.Landing, onChange: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "Chooses which half of the flight the debrief shows, each with its airport and the runway the recording matched. A part that wasn't recorded can't be chosen.",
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
    options: [takeoff, { ...landing, runway: null, isRecorded: false, absence: "Not flown yet" }],
    active: DebriefPart.Takeoff,
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", { name: /^Landing/ });
    await expect(button).toBeDisabled();
    await expect(button).toHaveTextContent("Not flown yet");
  },
};
