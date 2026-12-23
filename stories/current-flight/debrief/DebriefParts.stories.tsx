import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { DebriefParts } from "~/features/debrief/components/DebriefParts";
import { landingDebrief, takeoffDebrief } from "../../fixtures/debrief";
import { atWidth } from "../../support/frames";

const WINDOW_HEIGHT = 860;

const meta = {
  title: "Current flight/Debrief/Takeoff and landing",
  component: DebriefParts,
  args: {
    takeoff: takeoffDebrief,
    landing: landingDebrief,
    departure: { iataCode: "FRA" },
    arrival: { iataCode: "JFK" },
    landingAbsence: "not flown yet",
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "From 960px of width the takeoff takes the top half of the window and the landing the bottom half, and the charts take the height that is left. Narrower, a switch shows one of them at a time.",
      },
    },
  },
} satisfies Meta<typeof DebriefParts>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnADesktop: Story = {
  decorators: [
    (Story) => (
      <div
        data-window={true}
        className="overflow-auto p-4 [container-type:size]"
        style={{ width: 1400, height: WINDOW_HEIGHT }}
      >
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const takeoff = await canvas.findByRole("region", { name: "Takeoff" });
    const landing = canvas.getByRole("region", { name: "Landing" });
    await expect(takeoff.offsetHeight).toBeLessThanOrEqual(WINDOW_HEIGHT / 2);
    await expect(landing.offsetHeight).toBeLessThanOrEqual(WINDOW_HEIGHT / 2);
    await expect(canvasElement.querySelector("[data-window]")?.scrollHeight).toBe(WINDOW_HEIGHT);
    await expect(canvas.queryByRole("group", { name: "Part of the flight" })).toBeNull();

    const climb = within(takeoff).getByRole("slider", { name: "Climb against the distance flown" });
    const before = climb.getAttribute("aria-valuenow");
    within(landing).getByRole("slider", { name: "Sink rate, pitch and G around touchdown" }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(climb).toHaveAttribute("aria-valuenow", before);
  },
};

const SHORT_WINDOW_HEIGHT = 604;

export const InAShortWindow: Story = {
  decorators: [
    (Story) => (
      <div
        data-window={true}
        className="overflow-auto p-4 [container-type:size]"
        style={{ width: 1200, height: SHORT_WINDOW_HEIGHT }}
      >
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Too low for three charts a tile: each keeps two, without the speed or the G its dial already gives, and the runway's distances move beside its title.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const landing = await canvas.findByRole("region", { name: "Landing" });
    await waitFor(() => expect(within(landing).getByText(/m past the threshold/)).toBeVisible());
    await expect(canvas.queryByText("Ground speed")).toBeNull();
    await expect(within(landing).getByText("Centreline")).toBeVisible();
    await expect(canvasElement.querySelector("[data-window]")?.scrollHeight).toBe(SHORT_WINDOW_HEIGHT);
  },
};

export const LandingNotFlownYet: Story = {
  ...OnADesktop,
  args: { landing: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("region", { name: "Takeoff" })).toBeVisible();
    await expect(canvas.getByText("Landing not flown yet")).toBeVisible();
  },
};

export const Narrow: Story = {
  decorators: [atWidth(700)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("region", { name: "Landing" })).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Takeoff" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Takeoff" }));
    await expect(canvas.getByRole("region", { name: "Takeoff" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Takeoff" })).toHaveFocus();
  },
};
