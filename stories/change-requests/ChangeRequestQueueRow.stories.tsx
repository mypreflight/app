import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { ChangeRequestQueueRow } from "~/features/change-request/components/Queue/ChangeRequestQueueRow";
import { crewProposal, gsxProposal } from "../fixtures/changeRequests";
import { atWidth } from "../support/frames";

const QUEUE_WIDTH = 384;

const meta = {
  title: "Change requests/Queue row",
  component: ChangeRequestQueueRow,
  decorators: [
    atWidth(QUEUE_WIDTH),
    (Story) => (
      <ul className="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <Story />
      </ul>
    ),
  ],
  args: {
    request: crewProposal,
    competingCount: 0,
    href: "/user-data-change-request/291d8720-943e-4f1b-8571-6f56660250c9",
    isSelected: false,
  },
} satisfies Meta<typeof ChangeRequestQueueRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FromCrew: Story = {
  parameters: {
    docs: { description: { story: "A cabin crew member proposed a change, so the row names them." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Rick Doe")).toBeVisible();
    await expect(canvas.getByText("Fueling")).toBeVisible();
  },
};

export const FromGsx: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "GSX reported the stand's wingspan through a pilot's Transponder while the aircraft stood parked. Nobody proposed it, so the row names GSX.",
      },
    },
  },
  args: { request: gsxProposal, competingCount: 1 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("GSX")).toBeVisible();
    await expect(canvas.getByText("Max wingspan")).toBeVisible();
    await expect(canvas.getByText(/more on this record/)).toBeVisible();
  },
};
