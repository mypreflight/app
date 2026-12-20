import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { RailClock } from "~/shared/ui/SideMenu/RailClock";

const meta = {
  title: "App shell/Side menu/Rail clock",
  component: RailClock,
  decorators: [
    (Story) => (
      <div className="flex w-16 justify-center py-3">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "The UTC time and date at the foot of the side menu's rail, the time every flight document is written in: hours and minutes with a small z, and the day with the month below.",
      },
    },
  },
} satisfies Meta<typeof RailClock>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Now: Story = {
  play: async ({ canvasElement }) => {
    const time = within(canvasElement).getByTitle("Coordinated Universal Time");
    const now = new Date();
    await expect(time).toHaveTextContent(/^\d{2}:\d{2}z\d{2} [A-Z]{3}$/);
    await expect(time.getAttribute("datetime")?.slice(0, 10)).toBe(now.toISOString().slice(0, 10));
  },
};
