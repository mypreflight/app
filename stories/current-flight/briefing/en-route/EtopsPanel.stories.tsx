import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { EtopsPanel } from "~/features/route/components/Etops/EtopsPanel";
import type { EtopsPlan } from "~/features/route/model/route.model";
import { natBriefing } from "../../../fixtures/briefing";
import { atWidth } from "../../../support/frames";

const meta = {
  title: "Current flight/Briefing/En route/ETOPS",
  component: EtopsPanel,
  decorators: [atWidth(390)],
  args: { plan: natBriefing.etops as EtopsPlan, airports: new Map() },
  parameters: {
    docs: {
      description: {
        component:
          "In the en-route briefing and the route documents of an ETOPS flight: the rule and threshold, each equal-time point with the airports it diverts to, and when each en-route airport is usable.",
      },
    },
  },
} satisfies Meta<typeof EtopsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AirportsUnavailable: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "When the airports cannot be loaded, the points' diversion airports and the suitability list both read Airport unavailable.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByText("Diverts to")).toHaveLength(3);
    await expect(canvas.getAllByText("Airport unavailable")).toHaveLength(6);
  },
};
