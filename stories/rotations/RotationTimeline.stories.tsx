import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { RotationTimelineChart } from "~/features/rotation/components/Timeline/RotationTimelineChart";
import { timeLegs } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import type { LegInProgress, TimelineSize } from "~/features/rotation/model/rotationTimeline.model";
import {
  BETWEEN_LEGS_NOW,
  FLOWN_LEGS,
  IN_FLIGHT_NOW,
  LH405_IN_FLIGHT,
  shuttleRotation,
  underwayRotation,
} from "../fixtures/rotations";

type Props = {
  rotation: Rotation;
  inProgress: LegInProgress | null;
  now: Date;
  size: TimelineSize;
};

function RotationTimeline({ rotation, inProgress, now, size }: Props) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <RotationTimelineChart
        legs={timeLegs(rotation, FLOWN_LEGS, inProgress)}
        now={now}
        size={size}
        legHref={size === "hero" ? (legId) => `/legs/${legId}` : undefined}
      />
    </div>
  );
}

const meta = {
  title: "Rotations/Timeline",
  component: RotationTimeline,
  args: { rotation: underwayRotation, inProgress: null, now: BETWEEN_LEGS_NOW, size: "hero" },
  argTypes: {
    rotation: { control: false },
    inProgress: { control: false },
    now: { control: false },
    size: { control: "inline-radio", options: ["hero", "row"] },
  },
  parameters: {
    docs: {
      description: {
        component:
          "A rotation on a UTC axis, sized to fit its first off-block and last on-block. Each leg is a bar from off-block to on-block: solid Signal Indigo once flown, solid up to now and dashed beyond while flying, dashed while planned, grey when cancelled. The large size adds the scheduled outline behind each flown leg, the days, the hours, the ground time's length and the time now; station codes stand above each departure and arrival and give way when they would collide. The hours step by 1, 2, 3, 6, 12 or 24 to fit the width.",
      },
    },
  },
} satisfies Meta<typeof RotationTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BetweenLegs: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("link", {
        name: /^LH404, FRA to JFK, off-block 03DEC 10:05z, on-block 03DEC 18:44z, 8h 39m block$/,
      }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: /^LH405, JFK to FRA, off-block scheduled 04DEC 17:40z/ }),
    ).toBeVisible();
    await expect(canvas.getByText("Now 20:30z")).toBeVisible();
    await expect(canvas.getByText("22h 56m")).toBeVisible();
  },
};

export const Flying: Story = {
  args: { inProgress: LH405_IN_FLIGHT, now: IN_FLIGHT_NOW },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("link", { name: /^LH405, JFK to FRA, off-block 04DEC 17:52z, on-block estimated 05DEC 02:03z/ }),
    ).toBeVisible();
    await expect(canvas.getByText("Now 22:10z")).toBeVisible();
  },
};

export const Row: Story = {
  args: { rotation: shuttleRotation, size: "row" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText(/^Now /)).toBeNull();
    await expect(canvas.getAllByText("BOS")).toHaveLength(2);
  },
};
