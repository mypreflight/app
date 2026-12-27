import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { EtopsCard } from "~/features/flight/components/Dashboard/Tracking/Card/EtopsCard";
import type { EtopsPlan } from "~/features/route/model/route.model";
import { natBriefing } from "../../fixtures/briefing";
import { etopsAirports, minutesFromNow, NOW } from "../../fixtures/trackingViews";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Current flight/Tracking/ETOPS card",
  component: EtopsCard,
  decorators: [atWidth(368)],
  args: {
    plan: natBriefing.etops as EtopsPlan,
    airports: etopsAirports,
    takeoff: minutesFromNow(-150),
    now: NOW,
    openAirportId: null,
    onOpenAirport: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "The ETOPS airports the flight plan names, with the runway planned there and when each can be used, and the times the flight enters the segment, is as far from both sides, and leaves it. Pressing an airport opens its window on the map beside.",
      },
    },
  },
} satisfies Meta<typeof EtopsCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FromTheFlightPlan: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("button")).toHaveLength(etopsAirports.length);
    await userEvent.click(canvas.getByRole("button", { name: new RegExp(etopsAirports[0].icaoCode) }));
    await expect(args.onOpenAirport).toHaveBeenCalledWith(etopsAirports[0].id);
  },
};

export const AirportOpenOnTheMap: Story = {
  args: { openAirportId: etopsAirports[0].id },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: new RegExp(etopsAirports[0].icaoCode) }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

export const SegmentBehind: Story = {
  args: { takeoff: minutesFromNow(-600) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Exit").parentElement).toHaveTextContent("ago");
  },
};
