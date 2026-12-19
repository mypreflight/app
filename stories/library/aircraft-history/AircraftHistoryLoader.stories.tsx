import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AircraftHistoryLoader } from "~/features/aircraft/components/History/AircraftHistoryLoader";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Loading",
  component: AircraftHistoryLoader,
  decorators: [atWidth(1096)],
  parameters: {
    docs: {
      description: {
        component:
          "Aircraft history while it loads: the search band and a row of empty cards with their plates, pulsing unless the pilot prefers reduced motion.",
      },
    },
  },
} satisfies Meta<typeof AircraftHistoryLoader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loading: Story = {
  parameters: { docs: { description: { story: "Shown until the history arrives." } } },
  play: async ({ canvasElement }) => {
    const loader = canvasElement.querySelector(".animate-pulse");
    await expect(loader).toHaveAttribute("aria-hidden", "true");
    await expect(loader?.querySelector(".sky-band")).not.toBeNull();
  },
};
