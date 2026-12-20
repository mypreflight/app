import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { PilotRotationRecord, type RecordedRotation } from "~/features/rotation/components/PilotRotationRecord";
import { timeLegs } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import {
  BETWEEN_LEGS_NOW,
  canceledRotation,
  FLOWN_LEGS,
  finishedRotation,
  ROTATION_OPERATORS,
  shuttleRotation,
} from "../fixtures/rotations";

function recorded(rotation: Rotation): RecordedRotation {
  return {
    rotation,
    legs: timeLegs(rotation, FLOWN_LEGS, null),
    operator: ROTATION_OPERATORS.get(rotation.operatorId) ?? null,
  };
}

const meta = {
  title: "Rotations/Completed",
  component: PilotRotationRecord,
  args: {
    rotations: [shuttleRotation, canceledRotation, finishedRotation].map(recorded),
    now: BETWEEN_LEGS_NOW,
  },
  argTypes: {
    rotations: { control: false },
    now: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
The record of the pilot's finished and cancelled rotations, below the active one on the Rotations page: a tinted card
with the count and the total block time, and a row per rotation in the order given (the page passes the latest first).
Each row has the fin, the name with a Canceled badge where it applies, the dates and legs, its own small timeline and
the block time, and opens the rotation.`,
      },
    },
  },
} satisfies Meta<typeof PilotRotationRecord>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SeveralRotations: Story = {
  parameters: {
    docs: {
      description: {
        story: "Three past rotations, one of them cancelled after its first leg.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Completed" })).toBeVisible();
    await expect(canvas.getByText((_, element) => element?.textContent === "3 rotations · 29h 15m")).toBeVisible();
    await expect(canvas.getAllByRole("link").map((row) => row.getAttribute("href"))).toEqual([
      `/rotations/${shuttleRotation.id}`,
      `/rotations/${canceledRotation.id}`,
      `/rotations/${finishedRotation.id}`,
    ]);
    await expect(canvas.getAllByText("Canceled")).toHaveLength(1);
  },
};

export const OneRotation: Story = {
  args: { rotations: [recorded(finishedRotation)] },
  parameters: {
    docs: {
      description: {
        story: "The first rotation the pilot has finished.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByText((_, element) => element?.textContent?.startsWith("1 rotation · ") === true),
    ).toBeVisible();
    await expect(canvas.getAllByRole("link")).toHaveLength(1);
  },
};
