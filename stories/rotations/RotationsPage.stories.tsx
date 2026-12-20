import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { PilotRotationsLoader } from "~/features/rotation/components/PilotRotationsLoader";
import { PilotRotationsOverview } from "~/features/rotation/components/PilotRotationsOverview";
import {
  BETWEEN_LEGS_NOW,
  canceledRotation,
  FLOWN_LEGS,
  finishedRotation,
  ROTATION_OPERATORS,
  shuttleRotation,
  underwayRotation,
} from "../fixtures/rotations";

const meta = {
  title: "Rotations/Page",
  component: PilotRotationsOverview,
  args: {
    active: [underwayRotation],
    completed: [finishedRotation, shuttleRotation, canceledRotation],
    flown: FLOWN_LEGS,
    inProgress: null,
    operators: ROTATION_OPERATORS,
    now: BETWEEN_LEGS_NOW,
  },
  argTypes: {
    active: { control: false },
    completed: { control: false },
    flown: { control: false },
    inProgress: { control: false },
    operators: { control: false },
    now: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
\`/rotations\`: the rotations Operations released to the pilot, read from \`GET user/me/rotations\`, with the legs
already flown joined from \`GET user/me/flight-history\` for their actual block times.

- **Active rotation.** A tinted card that leads the page: the airline's fin, the name and status, an Open button for
  the next leg's flight, and the rotation as a duty timeline on a UTC axis. Flown legs are solid Signal Indigo bars
  inside their scheduled outline, legs still to fly are dashed, and the ground time at each station is a grey pill with
  its length. A black line marks now. The timeline draws in from the left the first time it is seen, and stands still
  with reduced motion. Below it: legs flown, block time flown, first off-block to last on-block, and the next block
  event, labelled actual, Est. or Sched.
- **Completed.** One card listing every finished or cancelled rotation, latest first, each row its own small timeline
  with the block time at the right. A row opens the rotation.

Block times come from the flight history where a leg is flown, from the current flight's timesheet for the leg in
hand, and from the schedule otherwise.`,
      },
    },
  },
} satisfies Meta<typeof PilotRotationsOverview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BetweenLegs: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "On the ground in New York between the two legs of a Lufthansa rotation, with three past rotations below, one of them cancelled.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: /FRA-JFK-FRA 2026-12-03/ })).toBeVisible();
    await expect(canvas.getByRole("link", { name: /Open LH405/ })).toHaveAttribute("href", "/track/lh405-flight");
    await expect(canvas.getByText(/^Sched\. off‑block LH405 ·/)).toHaveTextContent(
      "Sched. off‑block LH405 · JFK → FRA",
    );
    await expect(canvas.getByText("04DEC · in 21h 10m")).toBeVisible();
    await expect(canvas.getByRole("link", { name: /^LH404, FRA to JFK, off-block 03DEC 10:05z/ })).toHaveAttribute(
      "href",
      "/flight-history/lh404-flight",
    );
    await expect(canvas.getByText((_, element) => element?.textContent === "3 rotations · 29h 15m")).toBeVisible();
    const rows = canvas.getAllByRole("link", { name: /(FRA|BOS)-\S+ 2026-11-\d\d/ });
    await expect(rows.map((row) => row.getAttribute("href"))).toEqual([
      `/rotations/${shuttleRotation.id}`,
      `/rotations/${canceledRotation.id}`,
      `/rotations/${finishedRotation.id}`,
    ]);
  },
};

export const NothingActive: Story = {
  args: { active: [] },
  parameters: {
    docs: {
      description: {
        story: "No rotation under way: the record of past rotations is the page.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("link", { name: /^Open / })).toBeNull();
    await expect(canvas.getByText("Completed")).toBeVisible();
  },
};

export const Loading: Story = {
  render: () => <PilotRotationsLoader />,
  parameters: {
    docs: {
      description: {
        story: "While the rotations and the flights flown load: the active card and three rows, pulsing.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status", { name: "Loading rotations" })).toBeVisible();
  },
};
