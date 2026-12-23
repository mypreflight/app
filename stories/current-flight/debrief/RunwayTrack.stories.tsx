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
    spans: [
      { key: "touchdown", label: "390 m", from: 0, to: landingDebrief.key.along },
      {
        key: "rollout",
        label: "2,000 m rollout",
        from: landingDebrief.key.along,
        to: landingDebrief.exit?.along ?? landingDebrief.key.along,
      },
    ],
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
          "The runway from above, close to its real proportions, with the path along it. The distances are drawn under it like dimensions on a plan. On a landing the tinted part is the touchdown zone, and the dots mark the speeds the aircraft slowed through.",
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
    await expect(canvas.getByText("2,000 m rollout")).toBeVisible();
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
    spans: [{ key: "roll", label: "1,840 m roll", from: 0, to: takeoffDebrief.key.along }],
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
