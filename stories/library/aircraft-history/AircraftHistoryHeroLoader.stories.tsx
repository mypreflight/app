import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AircraftHistoryHeroLoader } from "~/features/aircraft/components/History/AircraftHistoryHeroLoader";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Aircraft hero loading",
  component: AircraftHistoryHeroLoader,
  decorators: [atWidth(1096)],
  parameters: {
    docs: {
      description: {
        component: "The top of an aircraft's page while the history loads: the sky band with its four figures empty.",
      },
    },
  },
} satisfies Meta<typeof AircraftHistoryHeroLoader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loading: Story = {
  parameters: { docs: { description: { story: "Shown until the history arrives." } } },
  play: async ({ canvasElement }) => {
    const loader = canvasElement.querySelector(".sky-band");
    await expect(loader).toHaveAttribute("aria-hidden", "true");
    await expect(loader?.querySelectorAll(".flex.flex-col.gap-1\\.5")).toHaveLength(4);
  },
};
