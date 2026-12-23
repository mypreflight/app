import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor, within } from "storybook/test";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { runwayReach } from "~/features/debrief/model/calculation/runwayFrame.calculation";
import { landingDebrief, takeoffDebrief } from "../../fixtures/debrief";
import { onCard } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Runway from above",
  component: RunwayTrack,
  decorators: [onCard],
  args: {
    frame: landingDebrief.frame,
    reach: runwayReach(landingDebrief.frame, 0.15),
    ground: landingDebrief.ground,
    exitTaxiway: landingDebrief.exitTaxiway,
    points: landingDebrief.trace.filter(({ along }) => along >= runwayReach(landingDebrief.frame, 0.15)[0]),
    keyPoint: landingDebrief.key,
    keyLabel: "Touchdown",
    spans: [
      { key: "touchdown", label: "390 m", summary: "390 m", from: 0, to: landingDebrief.key.along },
      {
        key: "rollout",
        label: "2,000 m rollout",
        summary: "2,000 m rollout",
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
          "The runway from above with the taxiways, aprons and buildings beside it, and the path along it. The runway is drawn wider than its true width until the zoom reaches it, and the ground beside it is to scale. On a landing the tinted part is the touchdown zone, the dots mark the speeds the aircraft slowed through, and the exit taken wears its sign. In the air the path lifts a few pixels off the ground, over a faint shadow.",
      },
    },
  },
} satisfies Meta<typeof RunwayTrack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Landing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("Touchdown")).toBeVisible());
    await expect(canvas.queryByText("Exit")).toBeNull();
    await waitFor(() => expect(canvas.getByText(landingDebrief.exitTaxiway?.name ?? "No exit")).toBeVisible());
    await waitFor(() => expect(canvas.getByText("2,000 m rollout")).toBeVisible());
  },
};

export const NoGroundDetail: Story = {
  args: { ground: takeoffDebrief.ground, exitTaxiway: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("Touchdown")).toBeVisible());
    await waitFor(() => expect(canvas.getByText("Exit")).toBeVisible());
    await waitFor(() => expect(canvas.getByText("2,000 m rollout")).toBeVisible());
  },
};

export const ZoomedOnTouchdown: Story = {
  args: { zoom: { view: { start: 0, end: 0.25 }, least: 0.1, change: fn() } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("Touchdown")).toBeVisible());
    await expect(canvas.queryByText("Exit")).toBeNull();
  },
};

export const Takeoff: Story = {
  args: {
    frame: takeoffDebrief.frame,
    reach: runwayReach(takeoffDebrief.frame),
    ground: takeoffDebrief.ground,
    exitTaxiway: null,
    points: takeoffDebrief.trace.filter(({ along }) => along <= runwayReach(takeoffDebrief.frame)[1]),
    keyPoint: takeoffDebrief.key,
    keyLabel: "Lift-off",
    spans: [{ key: "roll", label: "1,840 m roll", summary: "1,840 m roll", from: 0, to: takeoffDebrief.key.along }],
    speedMarks: [],
    exit: null,
    showsTouchdownZone: false,
    at: takeoffDebrief.key.at,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("Lift-off")).toBeVisible());
    await expect(canvas.queryByText("Exit")).toBeNull();
  },
};
