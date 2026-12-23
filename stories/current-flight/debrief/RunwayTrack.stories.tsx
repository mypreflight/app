import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { landingDebrief, takeoffDebrief } from "../../fixtures/debrief";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Runway from above",
  component: RunwayTrack,
  decorators: [onCard],
  args: {
    frame: landingDebrief.frame,
    points: landingDebrief.trace.filter(({ along }) => along >= landingDebrief.frame.pavementStart),
    keyPoint: landingDebrief.key,
    keyLabel: "Touchdown",
    speedMarks: landingDebrief.speedMarks,
    exit: landingDebrief.exit,
    showsTouchdownZone: true,
    at: landingDebrief.key.at,
    zoom: { view: null, least: 0.1, change: fn() },
  },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The path along the runway, measured from the threshold. The width is drawn larger than the length so an offset of a metre or two can be seen, and the caption says by how much. On a landing the tinted part is the touchdown zone, and the dots mark the speeds the aircraft slowed through.",
      },
    },
  },
} satisfies Meta<typeof RunwayTrack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Landing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Touchdown")).toBeVisible();
    await expect(canvas.getByText("Exit")).toBeVisible();
  },
};

export const ZoomedOnTouchdown: Story = {
  args: { zoom: { view: { start: 0, end: 0.25 }, least: 0.1, change: fn() } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Touchdown")).toBeVisible();
    await expect(canvas.queryByText("Exit")).toBeNull();
  },
};

export const Takeoff: Story = {
  args: {
    frame: takeoffDebrief.frame,
    points: takeoffDebrief.trace.filter(({ along }) => along <= takeoffDebrief.frame.pavementEnd),
    keyPoint: takeoffDebrief.key,
    keyLabel: "Lift-off",
    speedMarks: [],
    exit: null,
    showsTouchdownZone: false,
    at: takeoffDebrief.key.at,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Lift-off")).toBeVisible();
    await expect(canvas.queryByText("Exit")).toBeNull();
  },
};
