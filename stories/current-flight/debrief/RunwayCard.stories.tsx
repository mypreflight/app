import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { RunwayTrack } from "~/features/debrief/components/Chart/RunwayTrack";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { RunwayCard } from "~/features/debrief/components/Section/RunwayCard";
import type { Runway } from "~/features/runway";
import { takeoffDebrief } from "../../fixtures/debrief";

const { frame, trace, key } = takeoffDebrief;

const meta = {
  title: "Current flight/Debrief/Runway card",
  component: RunwayCard,
  args: {
    runway: frame.runway as Runway,
    airport: "FRA",
    aside: null,
    figures: <DebriefFigure label="Lift-off point" value="1,840" unit="m" note="Past the threshold" />,
    children: (
      <RunwayTrack
        frame={frame}
        points={trace.filter(({ along }) => along <= frame.pavementEnd)}
        keyPoint={key}
        keyLabel="Lift-off"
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
        component:
          "The path along the runway beside the runway's own threshold, drawn as on the Airport card, and the figures measured against it.",
      },
    },
  },
} satisfies Meta<typeof RunwayCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Takeoff: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("img", { name: /Runway 07C from above/ })).toBeVisible();
    await expect(canvas.getByText("Past the threshold")).toBeVisible();
  },
};
