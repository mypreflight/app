import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import {
  approachPoints,
  approachReach,
  approachRows,
  climbRows,
  distanceFlown,
  distanceToThreshold,
} from "~/features/debrief/model/calculation/debriefPlots.calculation";
import { ticksWithin } from "~/features/debrief/model/calculation/plot.calculation";
import { landingDebrief, takeoffDebrief } from "../../fixtures/debrief";
import { onCard } from "../../support/frames";

function Approach() {
  const [at, setAt] = useState(landingDebrief.key.at);
  const reach = approachReach(landingDebrief);

  return (
    <PlotStack
      label="Approach against the distance to the runway"
      points={approachPoints(landingDebrief)}
      x={distanceToThreshold}
      domain={[reach, distanceToThreshold(landingDebrief.key)]}
      ticks={ticksWithin([0, reach], 6)}
      axis="NM to the threshold"
      rows={approachRows(landingDebrief)}
      configuration={landingDebrief.configuration}
      at={at}
      onPick={setAt}
    />
  );
}

function Climb() {
  const [at, setAt] = useState(takeoffDebrief.key.at);
  const { trace, key, configuration } = takeoffDebrief;
  const reach = distanceFlown(trace[trace.length - 1]);

  return (
    <PlotStack
      label="Climb against the distance flown"
      points={trace}
      x={distanceFlown}
      domain={[0, reach]}
      ticks={ticksWithin([0, reach], 6)}
      axis="NM flown from the start of the roll"
      rows={climbRows(takeoffDebrief)}
      marks={[{ at: distanceFlown(key), label: "Lift-off" }]}
      configuration={configuration}
      at={at}
      onPick={setAt}
    />
  );
}

const meta = {
  title: "Current flight/Debrief/Profile chart",
  component: Approach,
  decorators: [onCard],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Readings stacked over one shared axis, each on its own scale, so no line is read against the wrong numbers. Pointing at any of them, or focusing the stack and using the arrow keys, moves the line on all of them and names the values. The approach is drawn against a 3° path with one dot either side and the localiser's full scale, for the pilot to compare with, not as a verdict.",
      },
    },
  },
} satisfies Meta<typeof Approach>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ApproachProfile: Story = {
  play: async ({ canvasElement }) => {
    const chart = within(canvasElement).getByRole("slider");
    await expect(within(canvasElement).getByText("Gear down")).toBeVisible();
    await expect(chart).toHaveAttribute("aria-valuetext", expect.stringContaining("Height above the runway 0 ft"));

    chart.focus();
    await userEvent.keyboard("{Home}");
    await expect(chart).toHaveAttribute("aria-valuenow", "0");
    await userEvent.keyboard("{ArrowRight}");
    await expect(chart).toHaveAttribute("aria-valuenow", "1");
  },
};

export const ClimbProfile: Story = {
  render: () => <Climb />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Gear up")).toBeVisible();
    await expect(within(canvasElement).getByText("Lift-off")).toBeVisible();
  },
};
