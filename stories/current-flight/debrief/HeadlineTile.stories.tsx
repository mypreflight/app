import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { FlightScene } from "~/features/debrief/components/Instrument/FlightScene";
import { HeadlineTile } from "~/features/debrief/components/Section/HeadlineTile";
import { landingDebrief } from "../../fixtures/debrief";

const meta = {
  title: "Current flight/Debrief/Headline figure",
  component: HeadlineTile,
  args: {
    title: "Sink rate at touchdown",
    value: "321",
    unit: "fpm",
    children: (
      <FlightScene
        points={landingDebrief.trace}
        keyPoint={landingDebrief.key}
        keyLabel="Touchdown"
        at={landingDebrief.key.at}
      />
    ),
  },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "The one figure the page is opened for, large, over the aircraft at the moment it belongs to.",
      },
    },
  },
} satisfies Meta<typeof HeadlineTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Touchdown: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const size = (element: Element) => Number.parseFloat(getComputedStyle(element).fontSize);
    await expect(size(canvas.getByText("321"))).toBeGreaterThan(
      size(canvas.getByRole("heading", { name: "Sink rate at touchdown" })),
    );
    await expect(canvas.getByRole("img", { name: /from the side at touchdown/ })).toBeVisible();
  },
};

export const WorkedOut: Story = {
  args: { note: "Worked out from the altitude" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Worked out from the altitude")).toBeVisible();
  },
};
