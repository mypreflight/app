import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { DebriefFact } from "~/features/debrief/components/Section/DebriefFact";
import { HeadlineTile } from "~/features/debrief/components/Section/HeadlineTile";

const meta = {
  title: "Current flight/Debrief/Headline figure",
  component: HeadlineTile,
  args: {
    title: "Sink rate at touchdown",
    value: "321",
    unit: "fpm",
    children: (
      <>
        <DebriefFact label="Indicated speed" value="135" unit="kt" />
        <DebriefFact label="Pitch" value="4.4°" note="Wings level" />
        <DebriefFact label="Peak G" value="1.29" note="+0.1 s" />
      </>
    ),
  },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "The one figure the page is opened for, large, beside the ones that explain it.",
      },
    },
  },
} satisfies Meta<typeof HeadlineTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Touchdown: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const size = (text: string) => Number.parseFloat(getComputedStyle(canvas.getByText(text)).fontSize);
    await expect(size("321")).toBeGreaterThan(size("135"));
  },
};

export const WorkedOut: Story = {
  args: { note: "Worked out from the altitude" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Worked out from the altitude")).toBeVisible();
  },
};
