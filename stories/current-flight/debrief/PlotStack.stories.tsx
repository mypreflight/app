import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import { PlotStack } from "~/features/debrief/components/Chart/PlotStack";
import { usePlotZoom } from "~/features/debrief/hooks/usePlotZoom";
import {
  approachDomain,
  approachPoints,
  approachRows,
  climbRows,
  distanceFlown,
  distanceToThreshold,
  nauticalTicks,
} from "~/features/debrief/model/calculation/debriefPlots.calculation";
import type { PlotDomain } from "~/features/debrief/model/plot.model";
import { landingDebrief, takeoffDebrief } from "../../fixtures/debrief";
import { onCard } from "../../support/frames";

function Approach() {
  const [at, setAt] = useState(landingDebrief.key.at);
  const domain = approachDomain(landingDebrief);
  const zoom = usePlotZoom(domain, 0.5);

  return (
    <PlotStack
      label="Approach against the distance to the runway"
      points={approachPoints(landingDebrief)}
      x={distanceToThreshold}
      domain={domain}
      ticks={nauticalTicks}
      rows={(visible) => approachRows(landingDebrief, visible)}
      zoom={zoom}
      marks={[{ at: 0, label: "Threshold" }]}
      pavementFrom={0}
      configuration={landingDebrief.configuration}
      at={at}
      onPick={setAt}
    />
  );
}

function Climb() {
  const [at, setAt] = useState(takeoffDebrief.key.at);
  const { trace, key, configuration } = takeoffDebrief;
  const domain: PlotDomain = [0, distanceFlown(trace[trace.length - 1])];
  const zoom = usePlotZoom(domain, 0.5);

  return (
    <PlotStack
      label="Climb against the distance flown"
      points={trace}
      x={distanceFlown}
      domain={domain}
      ticks={nauticalTicks}
      rows={(visible) => climbRows(takeoffDebrief, visible)}
      zoom={zoom}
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
          "Readings stacked over one shared axis, each on its own scale, so no line is read against the wrong numbers. Pointing at any of them, or focusing the stack and using the arrow keys, moves the line on all of them and names the values. The approach is drawn against a 3° path with one dot either side and the localiser's full scale, down to the runway on the ground from its threshold, for the pilot to compare with, not as a verdict. ⌘ or Ctrl with the wheel, a pinch, or + and − zoom the shared axis, a drag moves along it and 0 shows it whole; the value scales refit to what is in view.",
      },
    },
  },
} satisfies Meta<typeof Approach>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ApproachProfile: Story = {
  play: async ({ canvasElement }) => {
    const chart = within(canvasElement).getByRole("slider");
    await waitFor(() => expect(within(canvasElement).getByText(/Gear down/)).toBeVisible());
    await expect(chart).toHaveAttribute("aria-valuetext", expect.stringContaining("Height 0 ft"));

    chart.focus();
    await userEvent.keyboard("{Home}");
    await expect(chart).toHaveAttribute("aria-valuenow", "0");
    await userEvent.keyboard("{ArrowRight}");
    await expect(chart).toHaveAttribute("aria-valuenow", "1");
  },
};

export const ZoomedIn: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chart = canvas.getByRole("slider");
    await expect(canvas.getByText("2,000")).toBeVisible();

    const drawn = canvasElement.querySelector(".debrief-sweep");
    chart.focus();
    await userEvent.keyboard("{+>12/}");
    await expect(canvasElement.querySelector(".debrief-sweep")).toBe(drawn);
    await expect(canvas.queryByText("2,000")).toBeNull();
    await expect(canvas.queryByText(/Gear down/)).toBeNull();
    await expect(chart).toHaveAttribute("aria-valuetext", expect.stringContaining("Height 0 ft"));

    await fireEvent.wheel(chart, { deltaY: -200 });
    await userEvent.keyboard("0");
    await expect(canvas.getByText("2,000")).toBeVisible();
  },
};

export const ClimbProfile: Story = {
  render: () => <Climb />,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText(/Gear up/)).toBeVisible());
    await waitFor(() => expect(within(canvasElement).getByText("Lift-off")).toBeVisible());
  },
};
