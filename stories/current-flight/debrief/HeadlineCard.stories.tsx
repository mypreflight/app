import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { DebriefFigure } from "~/features/debrief/components/Section/DebriefFigure";
import { HeadlineCard } from "~/features/debrief/components/Section/HeadlineCard";

const meta = {
  title: "Current flight/Debrief/Headline card",
  component: HeadlineCard,
  args: {
    title: "Touchdown",
    value: "321",
    unit: "fpm",
    caption: "Sink rate at touchdown, the simulator's own value",
    children: (
      <>
        <DebriefFigure isTile label="Indicated speed" value="135" unit="kt" note="128 kt over the ground" />
        <DebriefFigure isTile label="Pitch" value="4.4°" note="Wings level" />
        <DebriefFigure isTile label="Peak G" value="1.29" note="+0.1 s from touchdown" />
      </>
    ),
  },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "The one figure the page is opened for, large, over the three that explain it.",
      },
    },
  },
} satisfies Meta<typeof HeadlineCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Touchdown: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const size = (text: string) => Number.parseFloat(getComputedStyle(canvas.getByText(text)).fontSize);
    await expect(size("321")).toBeGreaterThan(size("135"));
  },
};

export const WithANote: Story = {
  args: { notes: ["This flight landed 2 times. The debrief shows the last landing."] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/landed 2 times/)).toBeVisible();
  },
};
