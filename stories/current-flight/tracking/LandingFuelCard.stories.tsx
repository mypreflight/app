import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { LandingFuelCard } from "~/features/flight/components/Dashboard/Tracking/Card/LandingFuelCard";
import { natBriefing, natBriefingWithReports } from "../../fixtures/briefing";
import { minutesFromNow } from "../../fixtures/trackingViews";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Current flight/Tracking/Landing fuel card",
  component: LandingFuelCard,
  decorators: [atWidth(368)],
  args: { title: "Fuel", fixes: natBriefing.route.fixes },
  parameters: {
    docs: {
      description: {
        component:
          "The fuel left on landing: the flight plan's, moved by what the pilot last reported at a fix. In cruise it shows the difference from the plan, on Approach the landing weight.",
      },
    },
  },
} satisfies Meta<typeof LandingFuelCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AsPlanned: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("From the flight plan")).toBeVisible();
  },
};

export const AfterAFuelReport: Story = {
  args: { fixes: natBriefingWithReports(minutesFromNow(-200), 3).route.fixes },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/^From the .+ report$/)).toBeVisible();
  },
};

export const LandingFigures: Story = {
  args: { title: "Landing figures", zeroFuelWeightKg: 163_600 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Landing weight")).toBeVisible();
  },
};
