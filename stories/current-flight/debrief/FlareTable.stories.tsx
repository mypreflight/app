import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { FlareTable } from "~/features/debrief/components/Section/FlareTable";
import { landingDebrief } from "../../fixtures/debrief";
import { atWidth, onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Flare table",
  component: FlareTable,
  decorators: [onCard, atWidth(380)],
  args: { rows: landingDebrief.flare, at: landingDebrief.key.at, onPick: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "The last 50 feet in numbers, and how much of the sink the flare took out. Choosing a height moves the replay and the charts to it.",
      },
    },
  },
} satisfies Meta<typeof FlareTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LastFiftyFeet: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "30 ft" }));
    await expect(args.onPick).toHaveBeenCalledWith(landingDebrief.flare.find(({ height }) => height === 30)?.at);
  },
};
