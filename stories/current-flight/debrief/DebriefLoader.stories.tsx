import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { DebriefLoader } from "~/features/debrief/components/DebriefLoader";

const meta = {
  title: "Current flight/Debrief/Loading",
  component: DebriefLoader,
  args: {},
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "While the recording and both airports' runways load: the first card and a chart, in gray, pulsing unless motion is reduced.",
      },
    },
  },
} satisfies Meta<typeof DebriefLoader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loading: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent("Loading the debrief");
  },
};
