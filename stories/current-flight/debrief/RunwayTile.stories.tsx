import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, waitFor, within } from "storybook/test";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { RunwayTile } from "~/features/debrief/components/Section/RunwayTile";
import { runwayReach } from "~/features/debrief/model/calculation/runwayFrame.calculation";
import { takeoffDebrief } from "../../fixtures/debrief";

const { frame, ground, trace, key } = takeoffDebrief;

const meta = {
  title: "Current flight/Debrief/On the runway",
  component: RunwayTile,
  args: {
    controls: null,
    note: "Within 3.5 m of centre",
    spans: [{ key: "roll", label: "1,840 m roll", summary: "1,840 m roll", from: 0, to: key.along }],
    children: (spans) => (
      <RunwayTrack
        frame={frame}
        reach={runwayReach(frame)}
        ground={ground}
        points={trace.filter(({ along }) => along <= runwayReach(frame)[1])}
        keyPoint={key}
        keyLabel="Lift-off"
        spans={spans}
        isFitted
        showsTouchdownZone={false}
        at={key.at}
        zoom={{ view: null, least: 1, change: () => undefined }}
      />
    ),
  },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "The path along the runway from above, with the distances measured on the drawing.",
      },
    },
  },
} satisfies Meta<typeof RunwayTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Takeoff: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("img", { name: /Runway 07C from above/ })).toBeVisible();
    await expect(canvas.getByText("Within 3.5 m of centre")).toBeVisible();
  },
};

export const InAShortWindow: Story = {
  args: { isFitted: true },
  decorators: [
    (Story) => (
      <div className="flex h-32 flex-col">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: { description: { story: "Too low to measure on the drawing, so the title names the distances." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("1,840 m roll").tagName).toBe("SPAN"));
    await expect(canvas.queryByText("Within 3.5 m of centre")).toBeNull();
  },
};
